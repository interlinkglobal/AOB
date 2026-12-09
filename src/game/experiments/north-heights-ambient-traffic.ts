/** Applied at district startup. Restore either traffic system on the next district load. */
export const NORTH_HEIGHTS_AMBIENT_TRAFFIC: Readonly<{
  vehicles: boolean;
  pedestrians: boolean;
}> = {
  vehicles: true,
  pedestrians: true,
};

export function northHeightsTrafficFeatures(traffic = NORTH_HEIGHTS_AMBIENT_TRAFFIC) {
  return {
    ...traffic,
    finch: false,
    dianeMission: false,
  };
}
