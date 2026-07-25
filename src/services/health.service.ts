import healthRepository from "../repositories/health.repository.js";

export default {
  check: async (): Promise<boolean> => {
    const isDbConnected = await healthRepository.check();
    return isDbConnected;
  },
};
