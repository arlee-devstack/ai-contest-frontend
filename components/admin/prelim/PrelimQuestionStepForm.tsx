"use client";

import {
  Modal,
  Form,
  Input,
  InputNumber,
  Checkbox,
  Space,
  Card,
  Button,
  Typography,
} from "antd";
import { useEffect } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { DEFAULT_PRELIM_QUESTION_POINTS, type PrelimQuestion } from "./types";
import MathContent from "@/components/math/MathContent";
import RichMathContent from "@/components/math/RichMathContent";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { escapeHtml } from "@/components/editor/htmlContent";
import {
  getPrelimChoiceValidationError,
  MIN_PRELIM_CHOICE_COUNT,
} from "./prelimChoiceUtils";

interface Props {
  open: boolean;
  initialValue?: PrelimQuestion | null;
  onCancel: () => void;
  onSubmit: (question: {
    question_text: string;
    image_key?: string | null;
    image_url?: string | null;
    points: number;
    choices: { id?: string; choice_text: string; is_correct: boolean }[];
  }) => void;
}

interface ChoiceFormValue {
  id?: string;
  choice_text: string;
  is_correct: boolean;
}

interface FormValues {
  question_text: string;
  points: number;
  choices: ChoiceFormValue[];
}

export default function PrelimQuestionStepForm({
  open,
  initialValue,
  onCancel,
  onSubmit,
}: Props) {
  const [form] = Form.useForm<FormValues>();
  const questionText = Form.useWatch("question_text", form);
  const choices = Form.useWatch("choices", form) ?? [];

  useEffect(() => {
    if (open) {
      if (initialValue) {
        form.setFieldsValue({
          question_text:
            initialValue.image_url && !initialValue.question_text.includes(initialValue.image_url)
              ? `<p>${escapeHtml(initialValue.question_text)}</p><p><img src="${escapeHtml(initialValue.image_url)}" alt="문제 이미지" data-size="large" data-layout="block"></p>`
              : initialValue.question_text,
          points: initialValue.points ?? DEFAULT_PRELIM_QUESTION_POINTS,
          choices: [...initialValue.choices]
            .sort((a, b) => a.order_no - b.order_no)
            .map((choice) => ({
              id: choice.id,
              choice_text: choice.choice_text,
              is_correct: choice.is_correct,
            })),
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          points: DEFAULT_PRELIM_QUESTION_POINTS,
          choices: Array.from({ length: MIN_PRELIM_CHOICE_COUNT }, () => ({
            choice_text: "",
            is_correct: false,
          })),
        });
      }
    }
  }, [open, initialValue, form]);

  const handleOk = async () => {
    const values = await form.validateFields();

    const choiceValidationError = getPrelimChoiceValidationError(values.choices);
    if (choiceValidationError) {
      form.setFields([
        { name: ["choices"], errors: [choiceValidationError] },
      ]);
      return;
    }

    onSubmit({
      question_text: values.question_text,
      image_key: null,
      image_url: null,
      points: values.points,
      choices: values.choices.map((choice) => ({
        id: choice.id,
        choice_text: choice.choice_text.trim(),
        is_correct: Boolean(choice.is_correct),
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

        <Form.List
          name="choices"
          rules={[
            {
              validator: async (_, value: ChoiceFormValue[] | undefined) => {
                const error = getPrelimChoiceValidationError(value ?? []);
                if (error) throw new Error(error);
              },
            },
          ]}
        >
          {(fields, { add, remove, move }, { errors }) => (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              <Space size={8}>
                <Typography.Text strong>선택지</Typography.Text>
                <Typography.Text type="secondary">
                  최소 2개 · 정답을 하나 이상 선택
                </Typography.Text>
              </Space>

              {fields.map((field, index) => (
                <Card key={field.key} size="small">
                  <Form.Item name={[field.name, "id"]} hidden>
                    <Input />
                  </Form.Item>

                  <Space align="start" size={10} style={{ width: "100%" }}>
                    <Form.Item
                      name={[field.name, "is_correct"]}
                      valuePropName="checked"
                      style={{ marginTop: 5, marginBottom: 0 }}
                    >
                      <Checkbox aria-label={`선택지 ${index + 1} 정답`} />
                    </Form.Item>

                    <Form.Item
                      label={`선택지 ${index + 1}`}
                      name={[field.name, "choice_text"]}
                      style={{ flex: 1, marginBottom: 0 }}
                      extra={
                        choices[index]?.choice_text?.trim() ? (
                          <span>
                            미리보기:{" "}
                            <MathContent>{choices[index].choice_text}</MathContent>
                          </span>
                        ) : undefined
                      }
                      rules={[
                        {
                          required: true,
                          whitespace: true,
                          message: `선택지 ${index + 1}을 입력해 주세요.`,
                        },
                      ]}
                    >
                      <Input placeholder={"일반 텍스트 또는 \\( x^2 \\)"} />
                    </Form.Item>

                    <Space size={2} style={{ marginTop: 30 }}>
                      <Button
                        aria-label={`선택지 ${index + 1} 위로 이동`}
                        icon={<ArrowUp size={15} />}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      />
                      <Button
                        aria-label={`선택지 ${index + 1} 아래로 이동`}
                        icon={<ArrowDown size={15} />}
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, index + 1)}
                      />
                      <Button
                        aria-label={`선택지 ${index + 1} 삭제`}
                        danger
                        icon={<Trash2 size={15} />}
                        disabled={fields.length <= MIN_PRELIM_CHOICE_COUNT}
                        onClick={() => remove(field.name)}
                      />
                    </Space>
                  </Space>
                </Card>
              ))}

              <Button
                block
                icon={<Plus size={16} />}
                onClick={() => add({ choice_text: "", is_correct: false })}
              >
                선택지 추가
              </Button>
              <Form.ErrorList errors={errors} />
            </Space>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
