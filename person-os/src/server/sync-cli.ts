import { seed } from "./seed.js";
import { readFixture, syncSource } from "./sync.js";

await seed();
for (const slug of ["hexaco_business", "schwartz_business"] as const) {
  const result = await syncSource(slug, readFixture(slug), "fixture");
  console.log(slug, result);
}
