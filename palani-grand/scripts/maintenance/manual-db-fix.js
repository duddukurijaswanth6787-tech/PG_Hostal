const { MongoClient, ObjectId } = require('mongodb');

async function main() {
  const url = "mongodb://localhost:27017/palani_grand?directConnection=true&authSource=admin";
  const client = new MongoClient(url);

  try {
    await client.connect();
    const db = client.db('palani_grand');
    
    console.log("USERS:");
    const users = await db.collection('User').find({ name: /test_2/i }).toArray();
    console.log(JSON.stringify(users, null, 2));

    if (users.length > 0) {
      const uId = users[0]._id;
      console.log("BOOKINGS for userId:", uId);
      
      // Try string and ObjectId
      const b1 = await db.collection('Booking').find({ userId: uId }).toArray();
      const b2 = await db.collection('Booking').find({ userId: uId.toString() }).toArray();
      
      console.log("Results with ObjectId:", b1.length);
      console.log("Results with string:", b2.length);
      
      if (b1.length > 0 || b2.length > 0) {
        const targetBooking = b1[0] || b2[0];
        console.log("TARGET_BOOKING_ID:", targetBooking._id);
        
        const nextDate = new Date();
        nextDate.setMonth(nextDate.getMonth() + 1);
        
        await db.collection('Booking').updateOne(
          { _id: targetBooking._id },
          { $set: { nextDueDate: nextDate, nextPaymentAmount: targetBooking.rentAmount || 8500 } }
        );
        console.log("SUCCESSFULLY UPDATED FUTURE FEE DATA");
      }
    }

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

main();
