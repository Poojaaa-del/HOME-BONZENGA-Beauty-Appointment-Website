import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { logger } from '../lib/logger';

const router = Router();

// Apply authentication to all admin routes
router.use(authenticate);
router.use(authorize(['ADMIN']));

// Validation schemas
const updateVendorStatusSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']),
  reason: z.string().optional()
});

const broadcastNotificationSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  type: z.enum(['INFO', 'WARNING', 'URGENT']).default('INFO'),
  targetRole: z.enum(['ALL', 'CUSTOMER', 'VENDOR']).default('ALL')
});

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter: any = {};
    if (startDate && endDate) {
      dateFilter.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    // Get key metrics
    const [
      totalUsers,
      totalVendors,
      totalBookings,
      totalRevenue,
      pendingVendors,
      activeBookings,
      completedBookings,
      cancelledBookings
    ] = await Promise.all([
      prisma.user.count(),
      prisma.vendor.count({ where: { status: 'APPROVED' } }),
      prisma.booking.count({ where: dateFilter }),
      prisma.booking.aggregate({
        where: { ...dateFilter, status: 'COMPLETED' },
        _sum: { total: true }
      }),
      prisma.vendor.count({ where: { status: 'PENDING' } }),
      prisma.booking.count({ 
        where: { 
          ...dateFilter, 
          status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] } 
        } 
      }),
      prisma.booking.count({ where: { ...dateFilter, status: 'COMPLETED' } }),
      prisma.booking.count({ where: { ...dateFilter, status: 'CANCELLED' } })
    ]);

    // Get revenue by day
    const revenueByDay = await prisma.$queryRaw`
      SELECT 
        DATE(createdAt) as date,
        COUNT(*) as bookings,
        SUM(CASE WHEN status = 'COMPLETED' THEN total ELSE 0 END) as revenue
      FROM bookings 
      WHERE status = 'COMPLETED'
      ${startDate && endDate ? `AND createdAt BETWEEN ${startDate} AND ${endDate}` : ''}
      GROUP BY DATE(createdAt)
      ORDER BY date DESC
      LIMIT 30
    `;

    // Get top vendors by revenue
    const topVendors = await prisma.$queryRaw`
      SELECT 
        v.shopName,
        u.firstName,
        u.lastName,
        COUNT(b.id) as totalBookings,
        SUM(CASE WHEN b.status = 'COMPLETED' THEN b.total ELSE 0 END) as revenue,
        AVG(r.rating) as avgRating
      FROM vendors v
      INNER JOIN users u ON v.userId = u.id
      LEFT JOIN bookings b ON v.id = b.vendorId
      LEFT JOIN reviews r ON v.id = r.vendorId
      WHERE v.status = 'APPROVED'
      ${startDate && endDate ? `AND b.createdAt BETWEEN ${startDate} AND ${endDate}` : ''}
      GROUP BY v.id, v.shopName, u.firstName, u.lastName
      ORDER BY revenue DESC
      LIMIT 10
    `;

    // Get top services by bookings
    const topServices = await prisma.$queryRaw`
      SELECT 
        s.name,
        sc.name as category,
        COUNT(bi.id) as bookingCount,
        SUM(bi.price * bi.quantity) as revenue
      FROM services s
      INNER JOIN service_category_map scm ON s.id = scm.serviceId
      INNER JOIN service_categories sc ON scm.categoryId = sc.id
      INNER JOIN booking_items bi ON s.id = bi.serviceId
      INNER JOIN bookings b ON bi.bookingId = b.id
      WHERE b.status = 'COMPLETED'
      ${startDate && endDate ? `AND b.createdAt BETWEEN ${startDate} AND ${endDate}` : ''}
      GROUP BY s.id, s.name, sc.name
      ORDER BY bookingCount DESC
      LIMIT 10
    `;

    res.json({
      metrics: {
        totalUsers,
        totalVendors,
        totalBookings,
        totalRevenue: totalRevenue._sum.total || 0,
        pendingVendors,
        activeBookings,
        completedBookings,
        cancelledBookings,
        conversionRate: totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0,
        cancellationRate: totalBookings > 0 ? (cancelledBookings / totalBookings) * 100 : 0
      },
      charts: {
        revenueByDay,
        topVendors,
        topServices
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/vendors
router.get('/vendors', async (req, res, next) => {
  try {
    const { status, page = '1', limit = '10' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const vendors = await prisma.vendor.findMany({
      where,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            avatar: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            bookings: true,
            reviews: true,
            services: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: parseInt(limit as string)
    });

    const total = await prisma.vendor.count({ where });

    res.json({
      vendors,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/vendors/:id
router.patch('/vendors/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = updateVendorStatusSchema.parse(req.body);

    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        user: true
      }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    const updatedVendor = await prisma.$transaction(async (tx) => {
      // Update vendor status
      const updated = await tx.vendor.update({
        where: { id },
        data: { status }
      });

      // Update user status based on vendor status
      let userStatus = 'ACTIVE';
      if (status === 'SUSPENDED') {
        userStatus = 'SUSPENDED';
      } else if (status === 'PENDING') {
        userStatus = 'PENDING';
      }

      await tx.user.update({
        where: { id: vendor.userId },
        data: { status: userStatus as any }
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: req.user!.id,
          action: 'VENDOR_STATUS_UPDATE',
          resource: 'VENDOR',
          resourceId: id,
          oldData: { status: vendor.status },
          newData: { status, reason }
        }
      });

      return updated;
    });

    logger.info(`Vendor ${id} status changed to ${status} by admin: ${req.user!.id}`);

    res.json({ vendor: updatedVendor });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/bookings
router.get('/bookings', async (req, res, next) => {
  try {
    const { status, vendorId, customerId, page = '1', limit = '10' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (status) where.status = status;
    if (vendorId) where.vendorId = vendorId;
    if (customerId) where.customerId = customerId;

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true
          }
        },
        vendor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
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
        payments: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: parseInt(limit as string)
    });

    const total = await prisma.booking.count({ where });

    res.json({
      bookings,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/bookings/:id
router.patch('/bookings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id }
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
          type: `ADMIN_STATUS_CHANGE_${status}`,
          data: { 
            adminId: req.user!.id,
            previousStatus: booking.status, 
            newStatus: status,
            notes 
          }
        }
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: req.user!.id,
          action: 'BOOKING_STATUS_UPDATE',
          resource: 'BOOKING',
          resourceId: id,
          oldData: { status: booking.status },
          newData: { status, notes }
        }
      });

      return updated;
    });

    logger.info(`Booking ${id} status changed to ${status} by admin: ${req.user!.id}`);

    res.json({ booking: updatedBooking });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/payments
router.get('/payments', async (req, res, next) => {
  try {
    const { status, method, page = '1', limit = '10' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (status) where.status = status;
    if (method) where.method = method;

    const payments = await prisma.payment.findMany({
      where,
      include: {
        booking: {
          include: {
            customer: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            },
            vendor: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          }
        },
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: parseInt(limit as string)
    });

    const total = await prisma.payment.count({ where });

    // Get payment summary
    const summary = await prisma.payment.groupBy({
      by: ['status'],
      _sum: {
        amount: true
      },
      _count: {
        id: true
      }
    });

    res.json({
      payments,
      summary,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/notifications/broadcast
router.post('/notifications/broadcast', async (req, res, next) => {
  try {
    const { title, message, type, targetRole } = broadcastNotificationSchema.parse(req.body);

    // Get target users
    const where: any = { status: 'ACTIVE' };
    if (targetRole !== 'ALL') {
      where.role = targetRole;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        fcmToken: true
      }
    });

    // Here you would integrate with FCM to send push notifications
    // For now, we'll just log the notification
    logger.info(`Broadcasting notification to ${users.length} users: ${title}`);

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: 'BROADCAST_NOTIFICATION',
        resource: 'NOTIFICATION',
        newData: { title, message, type, targetRole, userCount: users.length }
      }
    });

    res.json({ 
      message: `Notification sent to ${users.length} users`,
      userCount: users.length 
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const { userId, action, resource, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (resource) where.resource = resource;

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: parseInt(limit as string)
    });

    const total = await prisma.auditLog.count({ where });

    res.json({
      logs,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    next(error);
  }
});

export { router as adminRoutes };