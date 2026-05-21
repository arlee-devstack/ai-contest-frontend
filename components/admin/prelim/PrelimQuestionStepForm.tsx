"use client";

import { Modal, Form, Input, Radio, Space } from "antd";
import { useEffect } from "react";
import type { PrelimQuestion } from "./types";

interface Props {
  open: boolean;
  initialValue?: PrelimQuestion | null;
  onCancel: () => void;
  onSubmit: (question: {
    question_text: string;
    choices: { choice_text: string; is_correct: boolean }[];
  }) => void;
}

interface FormValues {
  question_text: string;
  choice1: string;
  choice2: string;
  choice3: string;
  choice4: string;
  correctIndex: number;
}

export default function PrelimQuestionStepForm({
  open,
  initialValue,
  onCancel,
  onSubmit,
}: Props) {
  const [form] = Form.useForm<FormValues>();

  useEffect(() => {
    if (open) {
      if (initialValue) {
        const correctIndex =
          initialValue.choices.findIndex((choice) => choice.is_correct) + 1;

        form.setFieldsValue({
          question_text: initialValue.question_text,
          choice1: initialValue.choices[0]?.choice_text || "",
          choice2: initialValue.choices[1]?.choice_text || "",
          choice3: initialValue.choices[2]?.choice_text || "",
          choice4: initialValue.choices[3]?.choice_text || "",
          correctIndex,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ correctIndex: 1 });
      }
    }
  }, [open, initialValue, form]);

  const handleOk = async () => {
    const values = await form.validateFields();

    onSubmit({
      question_text: values.question_text,
      choices: [
        { choice_text: values.choice1, is_correct: values.correctIndex === 1 },
        { choice_text: values.choice2, is_correct: values.correctIndex === 2 },
        { choice_text: values.choice3, is_correct: values.correctIndex === 3 },
        { choice_text: values.choice4, is_correct: values.correctIndex === 4 },
      ],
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
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="문제 내용"
          name="question_text"
          rules={[{ required: true, message: "문제 내용을 입력해 주세요." }]}
        >
          <Input.TextArea rows={4} placeholder="문제 내용을 입력하세요." />
        </Form.Item>

        <Space orientation="vertical" size={0} style={{ width: "100%" }}>
          <Form.Item
            label="선택지 1"
            name="choice1"
            rules={[{ required: true, message: "선택지 1을 입력해 주세요." }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="선택지 2"
            name="choice2"
            rules={[{ required: true, message: "선택지 2를 입력해 주세요." }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="선택지 3"
            name="choice3"
            rules={[{ required: true, message: "선택지 3을 입력해 주세요." }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="선택지 4"
            name="choice4"
            rules={[{ required: true, message: "선택지 4를 입력해 주세요." }]}
          >
            <Input />
          </Form.Item>
        </Space>

        <Form.Item
          label="정답 선택"
          name="correctIndex"
          rules={[{ required: true, message: "정답을 선택해 주세요." }]}
        >
          <Radio.Group>
            <Space orientation="vertical">
              <Radio value={1}>선택지 1</Radio>
              <Radio value={2}>선택지 2</Radio>
              <Radio value={3}>선택지 3</Radio>
              <Radio value={4}>선택지 4</Radio>
            </Space>
          </Radio.Group>
        </Form.Item>
      </Form>
    </Modal>
  );
}