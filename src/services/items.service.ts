import itemsRepository, { Item } from "../repositories/items.repository.js";

export interface CreateItemInput {
  name: string;
  initial_quantity: number;
}

export default {
  create: async (input: CreateItemInput): Promise<Item> => {
    const item = await itemsRepository.create(input);

    return item;
  },
  getItem: async (id: string): Promise<Item> => {
    const item = await itemsRepository.getItemById(id);

    return item;
  },
};
