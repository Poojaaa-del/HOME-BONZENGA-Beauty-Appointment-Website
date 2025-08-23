import { Router } from 'express';
import { Request, Response } from 'express';
import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia'
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// Stripe webhook handler
router.post('/stripe', async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    logger.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      
      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
        break;
      
      case 'charge.dispute.created':
        await handleChargeDisputeCreated(event.data.object as Stripe.Dispute);
        break;
      
      default:
        logger.info(`Unhandled Stripe event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Error processing Stripe webhook:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const bookingId = paymentIntent.metadata.bookingId;
  
  if (!bookingId) {
    logger.warn('Payment intent succeeded but no booking ID in metadata');
    return;
  }

  await prisma.$transaction(async (tx) => {
    // Update payment status
    await tx.payment.updateMany({
      where: {
        gatewayId: paymentIntent.id,
        status: 'PROCESSING'
      },
      data: {
        status: 'COMPLETED',
        gatewayResponse: {
          status: paymentIntent.status,
          amount_received: paymentIntent.amount_received,
          charges: paymentIntent.charges
        }
      }
    });

    // Update booking status
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED' }
    });

    // Create booking event
    await tx.bookingEvent.create({
      data: {
        bookingId,
        type: 'PAYMENT_CONFIRMED',
        data: {
          paymentIntentId: paymentIntent.id,
          amount: paymentIntent.amount_received
        }
      }
    });
  });

  logger.info(`Payment confirmed for booking: ${bookingId}`);
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const bookingId = paymentIntent.metadata.bookingId;
  
  if (!bookingId) {
    logger.warn('Payment intent failed but no booking ID in metadata');
    return;
  }

  await prisma.$transaction(async (tx) => {
    // Update payment status
    await tx.payment.updateMany({
      where: {
        gatewayId: paymentIntent.id,
        status: { in: ['PENDING', 'PROCESSING'] }
      },
      data: {
        status: 'FAILED',
        gatewayResponse: {
          status: paymentIntent.status,
          last_payment_error: paymentIntent.last_payment_error
        }
      }
    });

    // Free up the slot
    await tx.vendorSlot.updateMany({
      where: { bookingId },
      data: {
        status: 'AVAILABLE',
        bookingId: null
      }
    });

    // Create booking event
    await tx.bookingEvent.create({
      data: {
        bookingId,
        type: 'PAYMENT_FAILED',
        data: {
          paymentIntentId: paymentIntent.id,
          error: paymentIntent.last_payment_error
        }
      }
    });
  });

  logger.info(`Payment failed for booking: ${bookingId}`);
}

async function handleChargeDisputeCreated(dispute: Stripe.Dispute) {
  const chargeId = dispute.charge as string;
  
  // Find the payment associated with this charge
  const payment = await prisma.payment.findFirst({
    where: {
      gatewayResponse: {
        path: ['charges', 'data'],
        array_contains: [{ id: chargeId }]
      }
    },
    include: {
      booking: true
    }
  });

  if (payment) {
    await prisma.bookingEvent.create({
      data: {
        bookingId: payment.bookingId,
        type: 'PAYMENT_DISPUTED',
        data: {
          disputeId: dispute.id,
          amount: dispute.amount,
          reason: dispute.reason,
          status: dispute.status
        }
      }
    });

    logger.warn(`Payment dispute created for booking: ${payment.bookingId}`);
  }
}

// Razorpay webhook handler (placeholder)
router.post('/razorpay', async (req: Request, res: Response) => {
  // Implement Razorpay webhook handling here
  logger.info('Razorpay webhook received:', req.body);
  res.json({ received: true });
});

export { router as webhookRoutes };