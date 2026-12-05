/** Applied at district startup. Restore either traffic system on the next district load. */
export const NORTH_HEIGHTS_AMBIENT_TRAFFIC: Readonly<{
  vehicles: boolean;
  pedestrians: boolean;
}> = {
  vehicles: false,
  pedestrians: false,
};

export function northHeightsTrafficFeatures(traffic = NORTH_HEIGHTS_AMBIENT_TRAFFIC) {
  return {
    ...traffic,
    finch: traffic.pedestrians,
    dianeMission: traffic.vehicles && traffic.pedestrians,
  };
}
