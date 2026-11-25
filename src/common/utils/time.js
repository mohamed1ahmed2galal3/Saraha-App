export function convertToMS(time, unit) {
  switch (unit) {
    case "s":
      return time * 1000;
    case "m":
      return time * 1000 * 60;
    case "h":
      return time * 1000 * 60 * 60;
    case "d":
      return time * 1000 * 60 * 60 * 24;
    default:
      throw new Error("Invalid unit");
  }
}

export function convertToSeconds(time, unit) {
  switch (unit) {
    case "m":
      return time * 60;
    case "h":
      return time * 60 * 60;
    case "d":
      return time * 60 * 60 * 24;
    default:
      throw new Error("Invalid unit");
  }
}
