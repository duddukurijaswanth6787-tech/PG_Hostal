const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findFirst({
      where: { name: { contains: 'test_2', mode: 'insensitive' } },
      include: { bookings: { orderBy: { createdAt: 'desc' }, take: 1 } }
    });

    if (user && user.bookings[0]) {
      const nextDate = new Date();
      nextDate.setMonth(nextDate.getMonth() + 1);
      
      await prisma.booking.update({
        where: { id: user.bookings[0].id },
        data: {
          nextDueDate: nextDate,
          nextPaymentAmount: user.bookings[0].rentAmount || 8500
        }
      });
      console.log("Successfully updated booking for test_2 with future fee data.");
    } else {
      console.log("User or booking not found.");
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
