const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findFirst({
      where: { name: { contains: 'test_2', mode: 'insensitive' } },
      include: {
        bookings: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!user) {
      console.log("No user found with name 'test_2'");
    } else {
      const booking = user.bookings[0];
      if (booking) {
        console.log("BOOKING_ID:", booking.id);
        console.log("STATUS:", booking.status);
        console.log("NEXT_DUE_DATE:", booking.nextDueDate);
        console.log("NEXT_PAYMENT_AMOUNT:", booking.nextPaymentAmount);
        console.log("RENT_AMOUNT:", booking.rentAmount);
      } else {
        console.log("User has no bookings.");
      }
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
