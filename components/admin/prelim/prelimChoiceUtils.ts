export const MIN_PRELIM_CHOICE_COUNT = 2;

type ChoiceWithOrder = {
  order_no: number;
  is_correct: boolean;
};

export function normalizePrelimChoiceOrder<T extends ChoiceWithOrder>(
  choices: T[]
): T[] {
  return choices.map((choice, index) => ({
    ...choice,
    order_no: index + 1,
  }));
}

export function getPrelimChoiceValidationError(
  choices: Pick<ChoiceWithOrder, "is_correct">[]
) {
  if (choices.length < MIN_PRELIM_CHOICE_COUNT) {
    return "선택지를 최소 2개 이상 추가해 주세요.";
  }
  if (!choices.some((choice) => choice.is_correct)) {
    return "정답을 하나 이상 선택해 주세요.";
  }
  return null;
}
