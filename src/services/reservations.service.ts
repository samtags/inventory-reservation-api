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

      if (!isUpdated) throw new Error("ITEM_QUANTITY_UPDATE_FAILED_ON_CREATE");

      return createdReservation;
    });

    return reservation;
  },
  confirm: async (id: string) => {
    const reservation = await transaction<Reservation>(async (client) => {
      // get reservation by id
      const reservationBeforeUpdate = await reservationsRepository.getById(
        id,
        client,
      );

      // check if reservation status. Only process PENDING reservations
      if (reservationBeforeUpdate.status !== "PENDING") {
        throw new Error("INVALID_OPERATION_ON_NON_PENDING_RESERVATION");
      }

      // check if reservation is expired. Only process reservations that are not expired
      const now = new Date();
      if (now > reservationBeforeUpdate.expires_at) {
        throw new Error("INVALID_OPERATION_ON_EXPIRED_RESERVATION");
      }

      // update reservation status to CONFIRMED
      const reservationAfterUpdate = await reservationsRepository.updateStatus(
        id,
        "CONFIRMED",
        client,
      );

      // update item quantity
      const isUpdated = await items.confirmQuantity(
        reservationBeforeUpdate.item_id,
        reservationBeforeUpdate.quantity,
        client,
      );

      if (!isUpdated) throw new Error("ITEM_QUANTITY_UPDATE_FAILED_ON_CONFIRM");

      // return updated reservation data
      return reservationAfterUpdate;
    });

    return reservation;
  },
  cancel: async (id: string) => {
    const reservation = await transaction<Reservation>(async (client) => {
      // get reservation by id
      const reservationBeforeUpdate = await reservationsRepository.getById(
        id,
        client,
      );

      // check if reservation status. Only process PENDING reservations
      if (reservationBeforeUpdate.status !== "PENDING") {
        throw new Error("INVALID_OPERATION_ON_NON_PENDING_RESERVATION");
      }

      // check if reservation is expired. Only process reservations that are not expired
      const now = new Date();
      if (now > reservationBeforeUpdate.expires_at) {
        throw new Error("INVALID_OPERATION_ON_EXPIRED_RESERVATION");
      }

      // update reservation status to CANCELLED
      const reservationAfterUpdate = await reservationsRepository.updateStatus(
        id,
        "CANCELLED",
        client,
      );

      // update item quantity
      const isUpdated = await items.releaseQuantity(
        reservationBeforeUpdate.item_id,
        reservationBeforeUpdate.quantity,
        client,
      );

      if (!isUpdated) throw new Error("ITEM_QUANTITY_UPDATE_FAILED_ON_CANCEL");

      // return updated reservation data
      return reservationAfterUpdate;
    });

    return reservation;
  },
  expire: async () => {
    return await transaction(async (client) => {
      // get all expired reservations
      const expiredReservations =
        await reservationsRepository.getExpiredReservations(client);

      console.debug(
        `Expired reservations found: ${JSON.stringify(expiredReservations, null, 2)}`,
      );

      await Promise.all(
        expiredReservations.map(async (expiredReservation) => {
          // update the reservation status to EXPIRED
          await reservationsRepository.updateStatus(
            expiredReservation.id,
            "EXPIRED",
            client,
          );

          // release held quantity
          const isUpdated = await items.releaseQuantity(
            expiredReservation.item_id,
            expiredReservation.quantity,
            client,
          );

          if (!isUpdated)
            throw new Error("ITEM_QUANTITY_UPDATE_FAILED_ON_EXPIRE");
        }),
      );

      return expiredReservations;
    });
  },
};
