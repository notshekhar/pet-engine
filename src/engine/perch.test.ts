import { describe, expect, test } from "bun:test";

import { ANIMALS, type PetKind } from "./animals";
import { type Company, newCompany } from "./company";
import { doesEver } from "./doings";
import { pastimeIdeas } from "./pastimes";
import { PASTIMES } from "./pastimes/names";
import { PERCH, isOnBack } from "./perch";
import type { Pet } from "./pet";
import { CHEST } from "./skeleton";
import { applyInput } from "./step";
import { DOCK, desk, petAt, run } from "./testing/desk";

const KINDS = ANIMALS.map(({ id }) => id);

/** The two of them, and a scene in which the first one climbs on the second. */
function climbing(kind: PetKind, x = 400): { company: Company; one: Pet; capybara: Pet } {
  const [one, capybara] = [petAt(kind, x), petAt("capybara", 470, 9)];
  const company = newCompany([one, capybara]);
  run(company, desk, 0.2);
  company.surpriseAt = Infinity;
  company.meetings = [{ cast: [one, capybara], scene: PERCH, part: -1, t: 0 }];
  return { company, one, capybara };
}
const isUp = (one: Pet, capybara: Pet): boolean => !one.inAir && isOnBack(one, capybara);

describe("on a capybara's back", () => {
  test.each(["black", "rat", "koala", "rabbit", "corgi", "munchkin", "raccoon"] as const)("%s gets up there, sleeps, and comes down again by itself", (kind) => {
    const { company, one, capybara } = climbing(kind);
    let [slept, moved] = [0, 0];
    const from = capybara.x;
    const isOver = run(company, desk, 40, () => {
      if (isUp(one, capybara)) {
        moved = Math.max(moved, Math.abs(capybara.x - from));
        if (one.plan[0]?.pose === "sleep") slept++;
      }
      return !company.meetings.length;
    });
    expect({ isOver, slept: slept > 500, moved: moved < 3, mate: one.mate }).toEqual({ isOver: true, slept: true, moved: true, mate: null });
    run(company, desk, 1);
    expect(one.floor).toBeCloseTo(DOCK.y);
  });

  test("it falls off when you take the capybara away, and lands on its feet", () => {
    const { company, one, capybara } = climbing("ginger");
    expect(run(company, desk, 15, () => isUp(one, capybara))).toBe(true);
    const [x, y] = capybara.joints[CHEST]!;
    applyInput(capybara, { kind: "grab", what: "pet", x, y }, desk);
    applyInput(capybara, { kind: "move", x, y: y + 150 }, desk);
    run(company, desk, 2);
    expect([Math.round(one.floor), one.inAir, one.mate]).toEqual([DOCK.y, false, null]);
  });

  test("only for those who are small enough, and only on a capybara", () => {
    const capybara = petAt("capybara", 400);
    const may = KINDS.filter((kind) => PERCH.weight(petAt(kind, 300), capybara) > 0);
    expect(may).toEqual(expect.arrayContaining(["ginger", "corgi", "rat", "koala", "red-panda"]));
    for (const kind of ["capybara", "lion", "elephant", "giraffe", "horse"] as const) expect(may).not.toContain(kind);
    for (const kind of KINDS.filter((id) => id !== "capybara")) expect(PERCH.weight(petAt("ginger", 300), petAt(kind, 400))).toBe(0);
  });

  test("it happens by itself", () => {
    const company = newCompany([petAt("ginger", 350), petAt("capybara", 470, 9), petAt("koala", 560, 31)]);
    company.surpriseAt = Infinity;
    expect(run(company, desk, 400, () => company.meetings.some(({ scene, part }) => scene.name === "perch" && part === 2))).toBe(true);
  });
});

test("the bath is the capybara's, and the tree is the koala's", () => {
  for (const [hobby, kind] of [["hotSpring", "capybara"], ["eucalyptus", "koala"]] as const) {
    expect(PASTIMES).toContain(hobby);
    expect(KINDS.filter((id) => doesEver({ kind: id }, hobby))).toEqual([kind]);
    expect(pastimeIdeas(petAt(kind, 440), desk).map(([name]) => name)).toContain(hobby);
  }
});
