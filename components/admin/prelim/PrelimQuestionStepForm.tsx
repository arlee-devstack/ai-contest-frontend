"use client";

import {
  Modal,
  Form,
  Input,
  InputNumber,
  Checkbox,
  Space,
  Upload,
  Button,
  Image,
  message,
} from "antd";
import { useEffect, useState } from "react";
import { DEFAULT_PRELIM_QUESTION_POINTS, type PrelimQuestion } from "./types";
import { apiFetchClient } from "@/lib/api/apiFetch.client";

const CHOICE_COUNT = 5;
const CHOICE_NUMBERS = Array.from({ length: CHOICE_COUNT }, (_, index) => index + 1);

type PrelimQuestionImageUploadResponse = {
  url: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
};

type UploadedQuestionImage = Pick<
  PrelimQuestionImageUploadResponse,
  "url" | "key" | "filename"
>;

async function uploadPrelimQuestionImage(
  file: File
): Promise<PrelimQuestionImageUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetchClient<PrelimQuestionImageUploadResponse>(
    "/api/uploads/prelim-question-image",
    {
      method: "POST",
      body: formData,
    }
  );
}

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
  const [uploadedImage, setUploadedImage] =
    useState<UploadedQuestionImage | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialValue) {
        const correctIndexes = initialValue.choices
          .map((choice, index) => (choice.is_correct ? index + 1 : null))
          .filter((choiceNumber): choiceNumber is number => choiceNumber !== null);

        form.setFieldsValue({
          question_text: initialValue.question_text,
          points: initialValue.points ?? DEFAULT_PRELIM_QUESTION_POINTS,
          choice1: initialValue.choices[0]?.choice_text || "",
          choice2: initialValue.choices[1]?.choice_text || "",
          choice3: initialValue.choices[2]?.choice_text || "",
          choice4: initialValue.choices[3]?.choice_text || "",
          choice5: initialValue.choices[4]?.choice_text || "",
          correctIndexes,
        });
        setUploadedImage(
          initialValue.image_key && initialValue.image_url
            ? {
                key: initialValue.image_key,
                url: initialValue.image_url,
                filename: "문제 이미지",
              }
            : null
        );
      } else {
        form.resetFields();
        form.setFieldsValue({
          points: DEFAULT_PRELIM_QUESTION_POINTS,
          correctIndexes: [],
        });
        setUploadedImage(null);
      }
    }
  }, [open, initialValue, form]);

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      message.warning("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    setUploadingImage(true);

    try {
      const uploaded = await uploadPrelimQuestionImage(file);
      setUploadedImage({
        key: uploaded.key,
        url: uploaded.url,
        filename: uploaded.filename,
      });
      message.success("문제 이미지가 업로드되었습니다.");
    } catch (error) {
      console.error(error);
      message.error("문제 이미지 업로드에 실패했습니다.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleOk = async () => {
    const values = await form.validateFields();

    onSubmit({
      question_text: values.question_text,
      image_key: uploadedImage?.key ?? null,
      image_url: uploadedImage?.url ?? null,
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
          rules={[{ required: true, message: "문제 내용을 입력해 주세요." }]}
        >
          <Input.TextArea rows={4} placeholder="문제 내용을 입력하세요." />
        </Form.Item>

        <Form.Item label="문제 이미지">
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            {uploadedImage && (
              <Image
                alt="문제 이미지"
                src={uploadedImage.url}
                style={{ maxHeight: 240, objectFit: "contain" }}
              />
            )}

            <Space wrap>
              <Upload
                accept="image/*"
                beforeUpload={async (file) => {
                  await handleImageUpload(file);
                  return Upload.LIST_IGNORE;
                }}
                disabled={uploadingImage}
                showUploadList={false}
              >
                <Button loading={uploadingImage}>이미지 업로드</Button>
              </Upload>

              {uploadedImage && (
                <Button danger onClick={() => setUploadedImage(null)}>
                  이미지 삭제
                </Button>
              )}
            </Space>
          </Space>
        </Form.Item>

        <Space orientation="vertical" size={0} style={{ width: "100%" }}>
          {CHOICE_NUMBERS.map((choiceNumber) => (
            <Form.Item
              key={choiceNumber}
              label={`선택지 ${choiceNumber}`}
              name={`choice${choiceNumber}`}
              rules={[
                {
                  required: true,
                  message: `선택지 ${choiceNumber}을 입력해 주세요.`,
                },
              ]}
            >
              <Input />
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