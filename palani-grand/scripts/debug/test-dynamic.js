const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const select = {
      id: true,
      status: true
    };
    select['nextDueDate'] = true;
    
    const bookings = await prisma.booking.findMany({
      take: 1,
      select
    });
    console.log("Success:", bookings);
  } catch (error) {
    console.error("DYNAMIC_SELECT_ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
