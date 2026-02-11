import { describe, it, expect } from "vitest";
import { getNodeWarnings } from "./nodeText";

describe("getNodeWarnings — action", () => {
  it("warns on question marks", () => {
    const warnings = getNodeWarnings("action", "Should I apply?");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/questions/i);
  });

  it("does not warn on clean action text", () => {
    expect(getNodeWarnings("action", "Send the application")).toHaveLength(0);
  });

  it("warns on 'think'", () => {
    const warnings = getNodeWarnings("action", "Think about the options");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'consider'", () => {
    const warnings = getNodeWarnings("action", "Consider the alternatives");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'figure out'", () => {
    const warnings = getNodeWarnings("action", "Figure out the schedule");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'decide'", () => {
    const warnings = getNodeWarnings("action", "Decide which one to pick");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'need to'", () => {
    const warnings = getNodeWarnings("action", "I need to do something");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'feel'", () => {
    const warnings = getNodeWarnings("action", "I feel like doing it");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'maybe'", () => {
    const warnings = getNodeWarnings("action", "Maybe start the project");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'wonder'", () => {
    const warnings = getNodeWarnings("action", "I wonder about it");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("warns on 'ponder'", () => {
    const warnings = getNodeWarnings("action", "Ponder the meaning");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/thinking verbs/i);
  });

  it("can return multiple warnings at once", () => {
    const warnings = getNodeWarnings("action", "Maybe think about it?");
    expect(warnings).toHaveLength(2);
  });
});

describe("getNodeWarnings — belief", () => {
  it("warns on multiple 'and' clauses", () => {
    const warnings = getNodeWarnings(
      "belief",
      "the project fails and the team quits and funding dries up"
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/multiple clauses/i);
  });

  it("does not warn on a single 'and'", () => {
    expect(
      getNodeWarnings("belief", "the project fails and the team quits")
    ).toHaveLength(0);
  });

  it("warns on 'I'll know what to do'", () => {
    const warnings = getNodeWarnings("belief", "I'll know what to do");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/tautologies|reassurances/i);
  });

  it("warns on 'it'll be fine'", () => {
    const warnings = getNodeWarnings("belief", "it'll be fine");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/tautologies|reassurances/i);
  });

  it("warns on 'it'll work out'", () => {
    const warnings = getNodeWarnings("belief", "it'll work out");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/tautologies|reassurances/i);
  });

  it("warns on 'I feel'", () => {
    const warnings = getNodeWarnings("belief", "I feel uncertain");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/emotional judgments/i);
  });

  it("warns on 'I hope'", () => {
    const warnings = getNodeWarnings("belief", "I hope it works");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/emotional judgments/i);
  });

  it("does not warn on clean belief text", () => {
    expect(
      getNodeWarnings("belief", "the deadline will be missed by two weeks")
    ).toHaveLength(0);
  });
});

describe("getNodeWarnings — constraint", () => {
  it("warns on 'I can't'", () => {
    const warnings = getNodeWarnings("constraint", "I can't do this");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/shutdown language/i);
  });

  it("warns on 'I cannot'", () => {
    const warnings = getNodeWarnings("constraint", "I cannot proceed");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/shutdown language/i);
  });

  it("warns on 'impossible'", () => {
    const warnings = getNodeWarnings("constraint", "This is impossible");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/shutdown language/i);
  });

  it("warns on 'I'm stuck'", () => {
    const warnings = getNodeWarnings("constraint", "I'm stuck here");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/shutdown language/i);
  });

  it("warns when text starts with 'I need'", () => {
    const warnings = getNodeWarnings("constraint", "I need more information");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/I need/i);
  });

  it("does not warn when 'I need' appears mid-sentence", () => {
    expect(
      getNodeWarnings("constraint", "the manager says I need approval")
    ).toHaveLength(0);
  });

  it("warns on 'big picture'", () => {
    const warnings = getNodeWarnings("constraint", "I see the big picture");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/abstract placeholders/i);
  });

  it("warns on 'clarity'", () => {
    const warnings = getNodeWarnings("constraint", "There is no clarity");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/abstract placeholders/i);
  });

  it("warns on 'figure out'", () => {
    const warnings = getNodeWarnings("constraint", "Need to figure out the plan");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/abstract placeholders/i);
  });

  it("does not warn on clean constraint text", () => {
    expect(
      getNodeWarnings("constraint", "a signed lease agreement exists")
    ).toHaveLength(0);
  });
});
