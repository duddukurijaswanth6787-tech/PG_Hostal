import { FloorRepository } from "@/repositories/FloorRepository";
import logger from "@/lib/logger";

export class FloorService {
    static async getAllFloors() {
        try {
            logger.info("Fetching all floors");
            return await FloorRepository.findAll();
        } catch (error) {
            logger.error("Error in FloorService.getAllFloors", { error });
            throw error;
        }
    }

    static async createFloor(number: number, name: string) {
        try {
            logger.info("Creating floor", { number, name });
            return await FloorRepository.create({ number, name });
        } catch (error) {
            logger.error("Error in FloorService.createFloor", { error });
            throw error;
        }
    }
}
