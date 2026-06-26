const countersByPrefix = new Map();

export function createId(prefix) {
  const timestamp = Date.now();
  const previous = countersByPrefix.get(prefix);
  const sequence = previous?.timestamp === timestamp ? previous.sequence + 1 : 0;

  countersByPrefix.set(prefix, { timestamp, sequence });

  return sequence === 0 ? `${prefix}_${timestamp}` : `${prefix}_${timestamp}_${sequence}`;
}
