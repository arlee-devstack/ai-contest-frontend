"use client";

import {
  Modal,
  Form,
  Input,
  InputNumber,
  Checkbox,
  Space,
  Card,
} from "antd";
import { useEffect } from "react";
import { DEFAULT_PRELIM_QUESTION_POINTS, type PrelimQuestion } from "./types";
import MathContent from "@/components/math/MathContent";
import RichMathContent from "@/components/math/RichMathContent";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { escapeHtml } from "@/components/editor/htmlContent";

const CHOICE_COUNT = 5;
const CHOICE_NUMBERS = Array.from({ length: CHOICE_COUNT }, (_, index) => index + 1);

interface Props {
  open: boolean;
  initialValue?: PrelimQuestion | null;
  onCancel: () => void;
  onSubmit: (question: {
    question_text: string;
    image_key?: string | null;
    image_url?: string | null;
    points: number;
    choices: { choice_text: string; is_correct: boolean }[];
  }) => void;
}

interface FormValues {
  question_text: string;
  points: number;
  choice1: string;
  choice2: string;
  choice3: string;
  choice4: string;
  choice5: string;
  correctIndexes: number[];
}

export default function PrelimQuestionStepForm({
  open,
  initialValue,
  onCancel,
  onSubmit,
}: Props) {
  const [form] = Form.useForm<FormValues>();
  const questionText = Form.useWatch("question_text", form);
  const choice1 = Form.useWatch("choice1", form);
  const choice2 = Form.useWatch("choice2", form);
  const choice3 = Form.useWatch("choice3", form);
  const choice4 = Form.useWatch("choice4", form);
  const choice5 = Form.useWatch("choice5", form);
  const choiceTexts = [choice1, choice2, choice3, choice4, choice5];
  useEffect(() => {
    if (open) {
      if (initialValue) {
        const correctIndexes = initialValue.choices
          .map((choice, index) => (choice.is_correct ? index + 1 : null))
          .filter((choiceNumber): choiceNumber is number => choiceNumber !== null);

        form.setFieldsValue({
          question_text:
            initialValue.image_url && !initialValue.question_text.includes(initialValue.image_url)
              ? `<p>${escapeHtml(initialValue.question_text)}</p><p><img src="${escapeHtml(initialValue.image_url)}" alt="문제 이미지" data-size="large" data-layout="block"></p>`
              : initialValue.question_text,
          points: initialValue.points ?? DEFAULT_PRELIM_QUESTION_POINTS,
          choice1: initialValue.choices[0]?.choice_text || "",
          choice2: initialValue.choices[1]?.choice_text || "",
          choice3: initialValue.choices[2]?.choice_text || "",
          choice4: initialValue.choices[3]?.choice_text || "",
          choice5: initialValue.choices[4]?.choice_text || "",
          correctIndexes,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          points: DEFAULT_PRELIM_QUESTION_POINTS,
          correctIndexes: [],
        });
      }
    }
  }, [open, initialValue, form]);

  const handleOk = async () => {
    const values = await form.validateFields();

    onSubmit({
      question_text: values.question_text,
      image_key: null,
      image_url: null,
      points: values.points,
      choices: CHOICE_NUMBERS.map((choiceNumber) => ({
        choice_text: values[`choice${choiceNumber}` as keyof FormValues] as string,
        is_correct: values.correctIndexes.includes(choiceNumber),
      })),
    });
  };

  return (
    <Modal
      title={initialValue ? "문항 수정" : "문항 추가"}
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText={initialValue ? "수정" : "추가"}
      cancelText="취소"
      destroyOnHidden
      width={900}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="배점"
          name="points"
          initialValue={DEFAULT_PRELIM_QUESTION_POINTS}
          rules={[
            { required: true, message: "배점을 입력해 주세요." },
            { type: "integer", min: 1, message: "배점은 1 이상의 정수여야 합니다." },
          ]}
        >
          <InputNumber
            min={1}
            precision={0}
            addonAfter="점"
            style={{ width: "100%" }}
          />
        </Form.Item>

        <Form.Item
          label="문제 내용"
          name="question_text"
          extra="인라인 수식은 \( ... \), 블록 수식은 \[ ... \] 형식으로 입력하세요. 이미지는 툴바에서 원하는 위치에 넣을 수 있으며 항상 중앙에 표시됩니다."
          rules={[
            {
              validator: (_, value: string) => {
                const hasImage = /<img\b/i.test(value || "");
                const text = (value || "")
                  .replace(/<[^>]*>/g, "")
                  .replace(/&nbsp;/g, " ")
                  .trim();
                return hasImage || text
                  ? Promise.resolve()
                  : Promise.reject(new Error("문제 내용을 입력해 주세요."));
              },
            },
          ]}
        >
          <RichTextEditor minHeight={220} centerImages />
        </Form.Item>

        {questionText?.trim() && (
          <Form.Item label="수식 및 문항 미리보기">
            <Card size="small">
              <RichMathContent content={questionText} className="prelim-question-content" />
            </Card>
          </Form.Item>
        )}

        <Space orientation="vertical" size={0} style={{ width: "100%" }}>
          {CHOICE_NUMBERS.map((choiceNumber) => (
            <Form.Item
              key={choiceNumber}
              label={`선택지 ${choiceNumber}`}
              name={`choice${choiceNumber}`}
              extra={
                choiceTexts[choiceNumber - 1]?.trim() ? (
                  <span>
                    미리보기:{" "}
                    <MathContent>{choiceTexts[choiceNumber - 1]}</MathContent>
                  </span>
                ) : undefined
              }
              rules={[
                {
                  required: true,
                  message: `선택지 ${choiceNumber}을 입력해 주세요.`,
                },
              ]}
            >
              <Input placeholder={"일반 텍스트 또는 \\( x^2 \\)"} />
            </Form.Item>
          ))}
        </Space>

        <Form.Item
          label="정답 선택"
          name="correctIndexes"
          rules={[
            {
              type: "array",
              min: 1,
              required: true,
              message: "정답을 하나 이상 선택해 주세요.",
            },
          ]}
        >
          <Checkbox.Group>
            <Space orientation="vertical">
              {CHOICE_NUMBERS.map((choiceNumber) => (
                <Checkbox key={choiceNumber} value={choiceNumber}>
                  선택지 {choiceNumber}
                </Checkbox>
              ))}
            </Space>
          </Checkbox.Group>
        </Form.Item>
      </Form>
    </Modal>
  );
}
