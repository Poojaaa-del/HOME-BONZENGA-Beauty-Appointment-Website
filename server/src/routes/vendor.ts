import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { logger } from '../lib/logger';

const router = Router();

// Apply authentication to all vendor routes
router.use(authenticate);
router.use(authorize(['VENDOR']));

// Validation schemas
const updateShopSchema = z.object({
  shopName: z.string().min(1).optional(),
  description: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  serviceRadius: z.number().min(1).max(50).optional(),
  advanceBooking: z.number().min(1).max(30).optional(),
  cancellation: z.number().min(1).max(72).optional(),
  mondayHours: z.string().optional(),
  tuesdayHours: z.string().optional(),
  wednesdayHours: z.string().optional(),
  thursdayHours: z.string().optional(),
  fridayHours: z.string().optional(),
  saturdayHours: z.string().optional(),
  sundayHours: z.string().optional()
});

const createServiceSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  duration: z.number().min(15),
  price: z.number().min(0),
  categoryIds: z.array(z.string()),
  image: z.string().optional()
});

const createAddonSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().min(0),
  duration: z.number().min(0).default(0)
});

const bulkSlotsSchema = z.object({
  startDate: z.string().transform(date => new Date(date)),
  endDate: z.string().transform(date => new Date(date)),
  timeSlots: z.array(z.object({
    startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
    endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
    daysOfWeek: z.array(z.number().min(0).max(6)) // 0 = Sunday, 6 = Saturday
  }))
});

// GET /api/vendor/me
router.get('/me', async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const vendor = await prisma.vendor.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            avatar: true
          }
        },
        services: {
          include: {
            categories: {
              include: {
                category: true
              }
            }
          }
        },
        addons: true,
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
          take: 5
        }
      }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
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

// PATCH /api/vendor/shop
router.patch('/shop', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = updateShopSchema.parse(req.body);

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const updatedVendor = await prisma.vendor.update({
      where: { id: vendor.id },
      data
    });

    logger.info(`Vendor shop updated: ${vendor.id}`);

    res.json({ vendor: updatedVendor });
  } catch (error) {
    next(error);
  }
});

// POST /api/vendor/services
router.post('/services', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = createServiceSchema.parse(req.body);

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const service = await prisma.$transaction(async (tx) => {
      // Create service
      const newService = await tx.service.create({
        data: {
          vendorId: vendor.id,
          name: data.name,
          description: data.description,
          duration: data.duration,
          price: data.price,
          image: data.image
        }
      });

      // Link to categories
      for (const categoryId of data.categoryIds) {
        await tx.serviceCategoryMap.create({
          data: {
            serviceId: newService.id,
            categoryId
          }
        });
      }

      return newService;
    });

    logger.info(`Service created: ${service.id} by vendor: ${vendor.id}`);

    res.status(201).json({ service });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendor/services
router.get('/services', async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const services = await prisma.service.findMany({
      where: { vendorId: vendor.id },
      include: {
        categories: {
          include: {
            category: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({ services });
  } catch (error) {
    next(error);
  }
});

// POST /api/vendor/addons
router.post('/addons', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = createAddonSchema.parse(req.body);

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const addon = await prisma.addon.create({
      data: {
        vendorId: vendor.id,
        ...data
      }
    });

    logger.info(`Addon created: ${addon.id} by vendor: ${vendor.id}`);

    res.status(201).json({ addon });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendor/bookings
router.get('/bookings', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const status = req.query.status as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const where: any = { vendorId: vendor.id };
    if (status) {
      where.status = status;
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            avatar: true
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
        payments: true
      },
      orderBy: {
        scheduledDate: 'asc'
      },
      skip,
      take: limit
    });

    const total = await prisma.booking.count({ where });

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

// PATCH /api/vendor/bookings/:id
router.patch('/bookings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const userId = req.user!.id;

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id,
        vendorId: vendor.id
      }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const updatedBooking = await prisma.$transaction(async (tx) => {
      const updated = await tx.booking.update({
        where: { id },
        data: {
          status,
          ...(notes && { notes })
        }
      });

      // Create booking event
      await tx.bookingEvent.create({
        data: {
          bookingId: id,
          type: `STATUS_CHANGED_${status}`,
          data: { previousStatus: booking.status, newStatus: status }
        }
      });

      // If cancelled, free up the slot
      if (status === 'CANCELLED') {
        await tx.vendorSlot.updateMany({
          where: { bookingId: id },
          data: {
            status: 'AVAILABLE',
            bookingId: null
          }
        });
      }

      return updated;
    });

    logger.info(`Booking ${id} status changed to ${status} by vendor: ${vendor.id}`);

    res.json({ booking: updatedBooking });
  } catch (error) {
    next(error);
  }
});

// POST /api/vendor/slots/bulk
router.post('/slots/bulk', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = bulkSlotsSchema.parse(req.body);

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const slots = [];
    const currentDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    while (currentDate <= endDate) {
      const dayOfWeek = currentDate.getDay();
      
      for (const timeSlot of data.timeSlots) {
        if (timeSlot.daysOfWeek.includes(dayOfWeek)) {
          slots.push({
            vendorId: vendor.id,
            date: new Date(currentDate),
            startTime: timeSlot.startTime,
            endTime: timeSlot.endTime,
            status: 'AVAILABLE' as const
          });
        }
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Bulk create slots (ignore duplicates)
    const createdSlots = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const slot of slots) {
        try {
          const created = await tx.vendorSlot.create({
            data: slot
          });
          results.push(created);
        } catch (error) {
          // Ignore duplicate key errors
          if (!error.message.includes('Unique constraint')) {
            throw error;
          }
        }
      }
      return results;
    });

    logger.info(`${createdSlots.length} slots created for vendor: ${vendor.id}`);

    res.status(201).json({ 
      message: `${createdSlots.length} slots created`,
      slots: createdSlots 
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendor/analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { startDate, endDate } = req.query;

    const vendor = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const dateFilter: any = { vendorId: vendor.id };
    if (startDate && endDate) {
      dateFilter.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    // Get basic metrics
    const [
      totalBookings,
      completedBookings,
      cancelledBookings,
      totalRevenue,
      avgRating,
      reviewCount
    ] = await Promise.all([
      prisma.booking.count({ where: dateFilter }),
      prisma.booking.count({ where: { ...dateFilter, status: 'COMPLETED' } }),
      prisma.booking.count({ where: { ...dateFilter, status: 'CANCELLED' } }),
      prisma.booking.aggregate({
        where: { ...dateFilter, status: 'COMPLETED' },
        _sum: { total: true }
      }),
      prisma.review.aggregate({
        where: { vendorId: vendor.id },
        _avg: { rating: true }
      }),
      prisma.review.count({ where: { vendorId: vendor.id } })
    ]);

    // Get bookings by day
    const bookingsByDay = await prisma.$queryRaw`
      SELECT 
        DATE(createdAt) as date,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'COMPLETED' THEN total ELSE 0 END) as revenue
      FROM bookings 
      WHERE vendorId = ${vendor.id}
      ${startDate && endDate ? `AND createdAt BETWEEN ${startDate} AND ${endDate}` : ''}
      GROUP BY DATE(createdAt)
      ORDER BY date DESC
      LIMIT 30
    `;

    // Get top services
    const topServices = await prisma.$queryRaw`
      SELECT 
        s.name,
        COUNT(bi.id) as bookingCount,
        SUM(bi.price * bi.quantity) as revenue
      FROM services s
      INNER JOIN booking_items bi ON s.id = bi.serviceId
      INNER JOIN bookings b ON bi.bookingId = b.id
      WHERE s.vendorId = ${vendor.id}
      ${startDate && endDate ? `AND b.createdAt BETWEEN ${startDate} AND ${endDate}` : ''}
      GROUP BY s.id, s.name
      ORDER BY bookingCount DESC
      LIMIT 10
    `;

    res.json({
      metrics: {
        totalBookings,
        completedBookings,
        cancelledBookings,
        totalRevenue: totalRevenue._sum.total || 0,
        avgRating: avgRating._avg.rating || 0,
        reviewCount,
        completionRate: totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0,
        cancellationRate: totalBookings > 0 ? (cancelledBookings / totalBookings) * 100 : 0
      },
      charts: {
        bookingsByDay,
        topServices
      }
    });
  } catch (error) {
    next(error);
  }
});

export { router as vendorRoutes };