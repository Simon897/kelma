import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { askingLeft, startsAgain } from "../lib/left";
import * as left from "../lib/left";

// what the page would read now
let seen: left.Left = {};
vi.mock("react", async (real) => ({ ...(await real<typeof import("react")>()), useSyncExternalStore: (_: unknown, get: () => unknown) => get() }));
const now = () => {
  renderToString(createElement(() => ((seen = left.useLeft()), null)));
  return seen;
};
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("knows nothing until the service has said so, then goes by the latest request", () => {
  vi.setSystemTime("2027-01-05T10:00:00Z");
  expect(now()).toEqual({});
  askingLeft()(null);
  expect(now()).toEqual({});
  const [first, second, third] = [askingLeft(), askingLeft(), askingLeft()];
  first("listen=39;translate=52");
  third("listen=37");
  second("listen=38;translate=51"); // an older answer that came late
  expect(now()).toEqual({ listen: 37, translate: 51 });
  askingLeft()("listen=40"); // another network has a count of its own
  expect(now()).toEqual({ listen: 40, translate: 51 });
  vi.setSystemTime("2027-01-06T00:00:01Z");
  expect(now()).toEqual({});
  askingLeft()("translate=59");
  expect(now()).toEqual({ translate: 59 });
});
it("gives the time the counts start again, at midnight UTC", () => {
  const at = startsAgain(new Date("2027-01-05T10:00:00Z"));
  const [h, m] = at.split(":").map(Number);
  const local = new Date("2027-01-06T00:00:00Z");
  expect([h, m]).toEqual([local.getHours(), local.getMinutes()]);
});
