import { expect, test } from "@playwright/test";
import {
  getPrelimChoiceValidationError,
  normalizePrelimChoiceOrder,
} from "../../components/admin/prelim/prelimChoiceUtils";

function makeChoices(count: number, correctIndex = 0) {
  return Array.from({ length: count }, (_, index) => ({
    id: `choice-${index + 1}`,
    choice_text: `선택지 ${index + 1}`,
    order_no: (index + 1) * 10,
    is_correct: index === correctIndex,
  }));
}

for (const count of [2, 4, 5, 6]) {
  test(`accepts and normalizes a question with ${count} choices`, () => {
    const choices = normalizePrelimChoiceOrder(makeChoices(count));

    expect(getPrelimChoiceValidationError(choices)).toBeNull();
    expect(choices.map((choice) => choice.order_no)).toEqual(
      Array.from({ length: count }, (_, index) => index + 1)
    );
  });
}

test("rejects a question with only one choice", () => {
  expect(getPrelimChoiceValidationError(makeChoices(1))).toContain("최소 2개");
});

test("rejects a question without a correct choice", () => {
  expect(getPrelimChoiceValidationError(makeChoices(4, -1))).toContain(
    "정답을 하나 이상"
  );
});

test("reassigns order numbers after deleting and rearranging choices", () => {
  const choices = makeChoices(6);
  const afterDelete = choices.filter((choice) => choice.id !== "choice-3");
  const rearranged = [
    afterDelete[4],
    afterDelete[0],
    afterDelete[1],
    afterDelete[2],
    afterDelete[3],
  ];

  const normalized = normalizePrelimChoiceOrder(rearranged);

  expect(normalized.map((choice) => choice.order_no)).toEqual([1, 2, 3, 4, 5]);
  expect(new Set(normalized.map((choice) => choice.order_no)).size).toBe(5);
  expect(normalized[0].id).toBe("choice-6");
});
