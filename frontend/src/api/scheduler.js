import api from "./axiosClient";

export const getJobByCaso = async (casoId) => {
  const res = await api.get(`/scheduler/by-caso/${casoId}`);
  return res.data;
};

export const createScheduledJob = async (data) => {
  const res = await api.post("/scheduler/jobs", data);
  return res.data;
};

export const deleteScheduledJob = async (casoId) => {
  const res = await api.delete(`/scheduler/jobs/${casoId}`);
  return res.data;
};
