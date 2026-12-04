import { status } from "./data";

export function Badge({ v }: { v: number }) {
  return <span className={"badge " + (v < 90 ? "low" : "")}>{status(v)}</span>;
}
