import reservationsRepository, {
  CreateReservationInput,
  Reservation,
} from "../repositories/reservations.repository.js";
import transaction from "../utils/db/transaction.js";
import items from "../repositories/items.repository.js";

export default {
  create: async (input: CreateReservationInput) => {
    const reservation = await transaction<Reservation>(async (client) => {
      // check if there is sufficient quantity available
      const quantityAvailable = await items.getQuantityAvailable(
        input.item_id,
        client,
      );

      if (quantityAvailable < input.quantity)
        throw new Error("INSUFFICIENT_QUANTITY");

      // create reservation
      const createdReservation = await reservationsRepository.create(
        input,
        client,
      );

      // update the item quantity
      const isUpdated = await items.reserveQuantity(
        input.item_id,
        input.quantity,
        client,
      );

      if (!isUpdated) throw new Error("ITEM_QUANTITY_UPDATE_FAILED");

      return createdReservation;
    });

    return reservation;
  },
};
