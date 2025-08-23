import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { logger } from '../lib/logger';

const router = Router();

// Apply authentication to all customer routes
router.use(authenticate);
router.use(authorize(['CUSTOMER']));

// Validation schemas
const nearbyServicesSchema = z.object({
  lat: z.string().transform(Number),
  lng: z.string().transform(Number),
  km: z.string().transform(Number).default(5),
  category: z.enum(['HAIR', 'MAKEUP', 'NAILS', 'SKINCARE', 'MASSAGE']).optional()
});

const createBookingSchema = z.object({
  vendorId: z.string(),
  scheduledDate: z.string().transform(date => new Date(date)),
  scheduledTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  addressId: z.string(),
  items: z.array(z.object({
    serviceId: z.string(),
    quantity: z.number().min(1).default(1),
    addons: z.array(z.object({
      addonId: z.string(),
      quantity: z.number().min(1).default(1)
    })).default([])
  })),
  couponCode: z.string().optional(),
  notes: z.string().optional()
});

// GET /api/customer/services/nearby
router.get('/services/nearby', async (req, res, next) => {
  try {
    const { lat, lng, km, category } = nearbyServicesSchema.parse(req.query);

    // Haversine formula for distance calculation
    const vendors = await prisma.$queryRaw`
      SELECT 
        v.*,
        u.firstName,
        u.lastName,
        u.avatar,
        (
          6371 * acos(
            cos(radians(${lat})) * 
            cos(radians(v.latitude)) * 
            cos(radians(v.longitude) - radians(${lng})) + 
            sin(radians(${lat})) * 
            sin(radians(v.latitude))
          )
        ) AS distance,
        AVG(r.rating) as avgRating,
        COUNT(r.id) as reviewCount
      FROM vendors v
      INNER JOIN users u ON v.userId = u.id
      LEFT JOIN reviews r ON v.id = r.vendorId
      WHERE v.status = 'APPROVED'
      AND u.status = 'ACTIVE'
      AND (
        6371 * acos(
          cos(radians(${lat})) * 
          cos(radians(v.latitude)) * 
          cos(radians(v.longitude) - radians(${lng})) + 
          sin(radians(${lat})) * 
          sin(radians(v.latitude))
        )
      ) <= ${km}
      GROUP BY v.id
      ORDER BY distance ASC
      LIMIT 50
    `;

    // Get services for each vendor
    const vendorIds = (vendors as any[]).map(v => v.id);
    
    const services = await prisma.service.findMany({
      where: {
        vendorId: { in: vendorIds },
        isActive: true,
        ...(category && {
          categories: {
            some: {
              category: {
                name: category
              }
            }
          }
        })
      },
      include: {
        categories: {
          include: {
            category: true
          }
        },
        addons: {
          include: {
            addon: true
          }
        }
      }
    });

    // Group services by vendor
    const vendorsWithServices = (vendors as any[]).map(vendor => ({
      ...vendor,
      avgRating: vendor.avgRating ? parseFloat(vendor.avgRating) : null,
      services: services.filter(s => s.vendorId === vendor.id)
    })).filter(vendor => vendor.services.length > 0);

    res.json({ vendors: vendorsWithServices });
  } catch (error) {
    next(error);
  }
});

// GET /api/customer/vendors/:vendorId/services
router.get('/vendors/:vendorId/services', async (req, res, next) => {
  try {
    const { vendorId } = req.params;

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: vendorId,
        status: 'APPROVED'
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true
          }
        },
        services: {
          where: { isActive: true },
          include: {
            categories: {
              include: {
                category: true
              }
            }
          }
        },
        addons: {
          where: { isActive: true }
        },
        reviews: {
          include: {
            customer: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 10
        }
      }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Calculate average rating
    const avgRating = vendor.reviews.length > 0
      ? vendor.reviews.reduce((sum, review) => sum + review.rating, 0) / vendor.reviews.length
      : null;

    res.json({
      vendor: {
        ...vendor,
        avgRating,
        reviewCount: vendor.reviews.length
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/customer/vendors/:vendorId/availability
router.get('/vendors/:vendorId/availability', async (req, res, next) => {
  try {
    const { vendorId } = req.params;
    const { date } = req.query;

    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'Date parameter is required' });
    }

    const targetDate = new Date(date);
    
    const slots = await prisma.vendorSlot.findMany({
      where: {
        vendorId,
        date: targetDate,
        status: 'AVAILABLE'
      },
      orderBy: {
        startTime: 'asc'
      }
    });

    res.json({ slots });
  } catch (error) {
    next(error);
  }
});

// POST /api/customer/bookings/create
router.post('/bookings/create', async (req, res, next) => {
  try {
    const data = createBookingSchema.parse(req.body);
    const customerId = req.user!.id;

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Verify vendor exists and is approved
      const vendor = await tx.vendor.findFirst({
        where: {
          id: data.vendorId,
          status: 'APPROVED'
        }
      });

      if (!vendor) {
        throw new Error('Vendor not found or not approved');
      }

      // Verify address belongs to customer
      const address = await tx.address.findFirst({
        where: {
          id: data.addressId,
          userId: customerId
        }
      });

      if (!address) {
        throw new Error('Address not found');
      }

      // Calculate pricing
      let subtotal = 0;
      let totalDuration = 0;

      for (const item of data.items) {
        const service = await tx.service.findFirst({
          where: {
            id: item.serviceId,
            vendorId: data.vendorId,
            isActive: true
          }
        });

        if (!service) {
          throw new Error(`Service ${item.serviceId} not found`);
        }

        subtotal += parseFloat(service.price.toString()) * item.quantity;
        totalDuration += service.duration * item.quantity;

        // Add addon pricing
        for (const addon of item.addons) {
          const addonData = await tx.addon.findFirst({
            where: {
              id: addon.addonId,
              vendorId: data.vendorId,
              isActive: true
            }
          });

          if (!addonData) {
            throw new Error(`Addon ${addon.addonId} not found`);
          }

          subtotal += parseFloat(addonData.price.toString()) * addon.quantity;
          totalDuration += addonData.duration * addon.quantity;
        }
      }

      // Apply coupon if provided
      let discount = 0;
      if (data.couponCode) {
        const coupon = await tx.coupon.findFirst({
          where: {
            code: data.couponCode,
            isActive: true,
            validFrom: { lte: new Date() },
            validUntil: { gte: new Date() }
          }
        });

        if (coupon && (!coupon.minAmount || subtotal >= parseFloat(coupon.minAmount.toString()))) {
          if (coupon.type === 'PERCENTAGE') {
            discount = subtotal * (parseFloat(coupon.value.toString()) / 100);
          } else {
            discount = parseFloat(coupon.value.toString());
          }

          if (coupon.maxDiscount && discount > parseFloat(coupon.maxDiscount.toString())) {
            discount = parseFloat(coupon.maxDiscount.toString());
          }

          // Update coupon usage
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usageCount: { increment: 1 } }
          });
        }
      }

      const tax = (subtotal - discount) * 0.18; // 18% GST
      const total = subtotal - discount + tax;

      // Check slot availability
      const slot = await tx.vendorSlot.findFirst({
        where: {
          vendorId: data.vendorId,
          date: data.scheduledDate,
          startTime: data.scheduledTime,
          status: 'AVAILABLE'
        }
      });

      if (!slot) {
        throw new Error('Time slot not available');
      }

      // Create booking
      const booking = await tx.booking.create({
        data: {
          customerId,
          vendorId: data.vendorId,
          scheduledDate: data.scheduledDate,
          scheduledTime: data.scheduledTime,
          duration: totalDuration,
          subtotal,
          discount,
          tax,
          total,
          addressId: data.addressId,
          notes: data.notes,
          status: 'PENDING'
        }
      });

      // Create booking items
      for (const item of data.items) {
        const service = await tx.service.findUnique({
          where: { id: item.serviceId }
        });

        const bookingItem = await tx.bookingItem.create({
          data: {
            bookingId: booking.id,
            serviceId: item.serviceId,
            quantity: item.quantity,
            price: service!.price
          }
        });

        // Create booking item addons
        for (const addon of item.addons) {
          const addonData = await tx.addon.findUnique({
            where: { id: addon.addonId }
          });

          await tx.bookingItemAddon.create({
            data: {
              bookingItemId: bookingItem.id,
              addonId: addon.addonId,
              quantity: addon.quantity,
              price: addonData!.price
            }
          });
        }
      }

      // Reserve the slot
      await tx.vendorSlot.update({
        where: { id: slot.id },
        data: {
          status: 'BOOKED',
          bookingId: booking.id
        }
      });

      // Create booking event
      await tx.bookingEvent.create({
        data: {
          bookingId: booking.id,
          type: 'CREATED',
          data: { customerId, vendorId: data.vendorId }
        }
      });

      return booking;
    });

    logger.info(`Booking created: ${result.id} by customer: ${customerId}`);

    res.status(201).json({ booking: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/customer/bookings/history
router.get('/bookings/history', async (req, res, next) => {
  try {
    const customerId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const bookings = await prisma.booking.findMany({
      where: { customerId },
      include: {
        vendor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true
              }
            }
          }
        },
        address: true,
        items: {
          include: {
            service: true,
            addons: {
              include: {
                addon: true
              }
            }
          }
        },
        payments: true,
        reviews: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    });

    const total = await prisma.booking.count({
      where: { customerId }
    });

    res.json({
      bookings,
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

// GET /api/customer/bookings/:id
router.get('/bookings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const customerId = req.user!.id;

    const booking = await prisma.booking.findFirst({
      where: {
        id,
        customerId
      },
      include: {
        vendor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
                phone: true
              }
            }
          }
        },
        address: true,
        items: {
          include: {
            service: true,
            addons: {
              include: {
                addon: true
              }
            }
          }
        },
        payments: true,
        reviews: true,
        events: {
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json({ booking });
  } catch (error) {
    next(error);
  }
});

export { router as customerRoutes };