import { Router } from 'express';
import { z } from 'zod';
import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { logger } from '../lib/logger';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia'
});

// Apply authentication to all payment routes
router.use(authenticate);

// Validation schemas
const processPaymentSchema = z.object({
  bookingId: z.string(),
  method: z.enum(['CARD', 'UPI', 'WALLET']),
  paymentMethodId: z.string().optional(), // Stripe payment method ID
  returnUrl: z.string().url().optional()
});

// POST /api/payments/process
router.post('/process', async (req, res, next) => {
  try {
    const { bookingId, method, paymentMethodId, returnUrl } = processPaymentSchema.parse(req.body);
    const userId = req.user!.id;

    // Get booking details
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        customerId: userId,
        status: 'PENDING'
      },
      include: {
        customer: true,
        vendor: {
          include: {
            user: true
          }
        }
      }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or not eligible for payment' });
    }

    // Check if payment already exists
    const existingPayment = await prisma.payment.findFirst({
      where: {
        bookingId,
        status: { in: ['PENDING', 'PROCESSING', 'COMPLETED'] }
      }
    });

    if (existingPayment) {
      return res.status(400).json({ error: 'Payment already exists for this booking' });
    }

    let paymentResult;

    if (method === 'CARD') {
      // Process Stripe payment
      try {
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(parseFloat(booking.total.toString()) * 100), // Convert to cents
          currency: 'inr',
          payment_method: paymentMethodId,
          confirmation_method: 'manual',
          confirm: true,
          return_url: returnUrl,
          metadata: {
            bookingId: booking.id,
            customerId: userId,
            vendorId: booking.vendorId
          }
        });

        paymentResult = {
          gatewayId: paymentIntent.id,
          gatewayResponse: {
            status: paymentIntent.status,
            client_secret: paymentIntent.client_secret
          }
        };

      } catch (stripeError: any) {
        logger.error('Stripe payment error:', stripeError);
        
        // Create failed payment record
        await prisma.payment.create({
          data: {
            bookingId,
            userId,
            amount: booking.total,
            method,
            status: 'FAILED',
            gatewayResponse: { error: stripeError.message }
          }
        });

        return res.status(400).json({ 
          error: 'Payment failed', 
          details: stripeError.message 
        });
      }
    } else {
      // For UPI/Wallet, you would integrate with Razorpay or similar
      // For now, we'll simulate the payment
      paymentResult = {
        gatewayId: `sim_${Date.now()}`,
        gatewayResponse: { status: 'succeeded' }
      };
    }

    // Create payment record
    const payment = await prisma.$transaction(async (tx) => {
      const newPayment = await tx.payment.create({
        data: {
          bookingId,
          userId,
          amount: booking.total,
          method,
          status: paymentResult.gatewayResponse.status === 'succeeded' ? 'COMPLETED' : 'PROCESSING',
          gatewayId: paymentResult.gatewayId,
          gatewayResponse: paymentResult.gatewayResponse
        }
      });

      // Update booking status if payment completed
      if (paymentResult.gatewayResponse.status === 'succeeded') {
        await tx.booking.update({
          where: { id: bookingId },
          data: { status: 'CONFIRMED' }
        });

        // Create booking event
        await tx.bookingEvent.create({
          data: {
            bookingId,
            type: 'PAYMENT_COMPLETED',
            data: { paymentId: newPayment.id, amount: booking.total }
          }
        });
      }

      return newPayment;
    });

    logger.info(`Payment processed: ${payment.id} for booking: ${bookingId}`);

    res.json({ 
      payment,
      requiresAction: paymentResult.gatewayResponse.status === 'requires_action',
      clientSecret: paymentResult.gatewayResponse.client_secret
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/payments/history
router.get('/history', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const payments = await prisma.payment.findMany({
      where: { userId },
      include: {
        booking: {
          include: {
            vendor: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                }
              }
            },
            items: {
              include: {
                service: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    });

    const total = await prisma.payment.count({
      where: { userId }
    });

    res.json({
      payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/:id/refund
router.post('/:id/refund', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, amount } = req.body;
    const userId = req.user!.id;

    const payment = await prisma.payment.findFirst({
      where: {
        id,
        userId,
        status: 'COMPLETED'
      },
      include: {
        booking: true
      }
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found or not eligible for refund' });
    }

    const refundAmount = amount || parseFloat(payment.amount.toString());

    let refundResult;

    if (payment.method === 'CARD' && payment.gatewayId) {
      // Process Stripe refund
      try {
        const refund = await stripe.refunds.create({
          payment_intent: payment.gatewayId,
          amount: Math.round(refundAmount * 100), // Convert to cents
          reason: 'requested_by_customer',
          metadata: {
            bookingId: payment.bookingId,
            originalPaymentId: payment.id,
            refundReason: reason
          }
        });

        refundResult = {
          success: true,
          refundId: refund.id,
          status: refund.status
        };

      } catch (stripeError: any) {
        logger.error('Stripe refund error:', stripeError);
        return res.status(400).json({ 
          error: 'Refund failed', 
          details: stripeError.message 
        });
      }
    } else {
      // For other payment methods, simulate refund
      refundResult = {
        success: true,
        refundId: `refund_${Date.now()}`,
        status: 'succeeded'
      };
    }

    // Update payment record
    const updatedPayment = await prisma.$transaction(async (tx) => {
      const updated = await tx.payment.update({
        where: { id },
        data: {
          status: 'REFUNDED',
          refundAmount,
          refundReason: reason,
          refundedAt: new Date(),
          gatewayResponse: {
            ...payment.gatewayResponse as any,
            refund: refundResult
          }
        }
      });

      // Update booking status
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'REFUNDED' }
      });

      // Create booking event
      await tx.bookingEvent.create({
        data: {
          bookingId: payment.bookingId,
          type: 'PAYMENT_REFUNDED',
          data: { 
            paymentId: id, 
            refundAmount, 
            reason,
            refundId: refundResult.refundId
          }
        }
      });

      // Free up the slot
      await tx.vendorSlot.updateMany({
        where: { bookingId: payment.bookingId },
        data: {
          status: 'AVAILABLE',
          bookingId: null
        }
      });

      return updated;
    });

    logger.info(`Payment refunded: ${id} amount: ${refundAmount}`);

    res.json({ 
      message: 'Refund processed successfully',
      payment: updatedPayment,
      refundId: refundResult.refundId
    });

  } catch (error) {
    next(error);
  }
});

export { router as paymentRoutes };