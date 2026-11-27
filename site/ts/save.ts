export type HDC2SaveData = {
  nickname: string,
  netWorth: number,

  /**
   * The IDs of the user's multiverses. Each step is annotated with the
   * multiverse it belongs to, and they are stored like that unordered in the
   * DB, we reconstruct the ordered tree from the root node.
   */
  multiverses: BigInt[],
};

export const prepareSave = () => { }
