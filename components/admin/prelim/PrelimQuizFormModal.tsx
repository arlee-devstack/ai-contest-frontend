"use client";

import {
  Button,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
  Steps,
  Typography,
  message,
  Card,
  List,
} from "antd";
import { useEffect, useMemo, useState } from "react";
import PrelimQuestionList from "./PrelimQuestionList";
import PrelimQuestionStepForm from "./PrelimQuestionStepForm";
import {
  DEFAULT_PRELIM_QUESTION_POINTS,
  DEFAULT_PRELIM_QUIZ_DURATION_SECONDS,
  positiveIntegerOr,
  type PrelimQuestion,
  type PrelimQuiz,
  type PrelimQuizKind,
  type QuizStatus,
} from "./types";
import { richTextToPlainText } from "@/components/editor/htmlContent";
import {
  getPrelimChoiceValidationError,
  normalizePrelimChoiceOrder,
} from "./prelimChoiceUtils";

const { Text } = Typography;

interface Props {
  open: boolean;
  quizType: PrelimQuizKind;
  initialValue?: PrelimQuiz | null;
  onCancel: () => void;
  onSave: (quiz: PrelimQuiz) => void;
}

interface QuizMetaFormValues {
  title: string;
  description: string;
  duration_seconds: number;
}

function makeId() {
  return Math.random().toString(36).slice(2, 11);
}

function normalizeQuestions(questions: PrelimQuestion[]): PrelimQuestion[] {
  return questions.map((question, qIndex) => ({
    ...question,
    order_no: qIndex + 1,
    choices: normalizePrelimChoiceOrder(question.choices),
  }));
}

function getInvalidQuestionMessage(questions: PrelimQuestion[]) {
  for (const question of questions) {
    const error = getPrelimChoiceValidationError(question.choices);
    if (error) {
      return `${question.order_no}번 문항: ${error}`;
    }
  }

  return null;
}

export default function PrelimQuizFormModal({
  open,
  quizType,
  initialValue,
  onCancel,
  onSave,
}: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [metaForm] = Form.useForm<QuizMetaFormValues>();
  const [questions, setQuestions] = useState<PrelimQuestion[]>([]);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<PrelimQuestion | null>(null);

  useEffect(() => {
    if (!open) return;

    metaForm.setFieldsValue({
      title: initialValue?.title ?? "",
      description: initialValue?.description ?? "",
      duration_seconds: positiveIntegerOr(
        initialValue?.duration_seconds,
        DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
      ),
    });

    const resetTimer = window.setTimeout(() => {
      setCurrentStep(0);
      setQuestions(normalizeQuestions(initialValue?.questions ?? []));
      setEditingQuestion(null);
      setQuestionModalOpen(false);
    }, 0);

    return () => window.clearTimeout(resetTimer);
  }, [open, initialValue, metaForm]);

  const quizTypeLabel = useMemo(
    () => (quizType === "AI" ? "AI 퀴즈" : "천문우주 퀴즈"),
    [quizType]
  );

  const handleNext = async () => {
    if (currentStep === 0) {
      await metaForm.validateFields();
      setCurrentStep(1);
      return;
    }

    if (currentStep === 1) {
      if (questions.length === 0) {
        message.warning("문항을 최소 1개 이상 추가해 주세요.");
        return;
      }
      setCurrentStep(2);
      return;
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleOpenAddQuestion = () => {
    setEditingQuestion(null);
    setQuestionModalOpen(true);
  };

  const handleOpenEditQuestion = (question: PrelimQuestion) => {
    setEditingQuestion(question);
    setQuestionModalOpen(true);
  };

  const handleDeleteQuestion = (questionId: string) => {
    const filtered = questions.filter((q) => q.id !== questionId);
    setQuestions(normalizeQuestions(filtered));
  };

  const handleMoveUp = (questionId: string) => {
    const idx = questions.findIndex((q) => q.id === questionId);
    if (idx <= 0) return;
    const copied = [...questions];
    [copied[idx - 1], copied[idx]] = [copied[idx], copied[idx - 1]];
    setQuestions(normalizeQuestions(copied));
  };

  const handleMoveDown = (questionId: string) => {
    const idx = questions.findIndex((q) => q.id === questionId);
    if (idx < 0 || idx >= questions.length - 1) return;
    const copied = [...questions];
    [copied[idx], copied[idx + 1]] = [copied[idx + 1], copied[idx]];
    setQuestions(normalizeQuestions(copied));
  };

  const handleSubmitQuestion = (payload: {
    question_text: string;
    image_key?: string | null;
    image_url?: string | null;
    points: number;
    choices: { id?: string; choice_text: string; is_correct: boolean }[];
  }) => {
    if (editingQuestion) {
      const updated = questions.map((question) => {
        if (question.id !== editingQuestion.id) return question;

        return {
          ...question,
          question_text: payload.question_text,
          image_key: payload.image_key ?? null,
          image_url: payload.image_url ?? null,
          points: positiveIntegerOr(payload.points, DEFAULT_PRELIM_QUESTION_POINTS),
          choices: payload.choices.map((choice, index) => ({
            id: choice.id ?? makeId(),
            choice_text: choice.choice_text,
            order_no: index + 1,
            is_correct: choice.is_correct,
          })),
        };
      });

      setQuestions(normalizeQuestions(updated));
    } else {
      const newQuestion: PrelimQuestion = {
        id: makeId(),
        question_text: payload.question_text,
        image_key: payload.image_key ?? null,
        image_url: payload.image_url ?? null,
        order_no: questions.length + 1,
        points: positiveIntegerOr(payload.points, DEFAULT_PRELIM_QUESTION_POINTS),
        choices: payload.choices.map((choice, index) => ({
          id: makeId(),
          choice_text: choice.choice_text,
          order_no: index + 1,
          is_correct: choice.is_correct,
        })),
      };

      setQuestions(normalizeQuestions([...questions, newQuestion]));
    }

    setQuestionModalOpen(false);
    setEditingQuestion(null);
  };

  const handleFinalSave = async () => {
    await metaForm.validateFields(["title", "description", "duration_seconds"]);

    const title = metaForm.getFieldValue("title") ?? "";
    const description = metaForm.getFieldValue("description") ?? "";
    const durationSeconds = positiveIntegerOr(
      metaForm.getFieldValue("duration_seconds"),
      DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
    );

    if (!title.trim()) {
      message.error("퀴즈 제목을 입력해 주세요.");
      setCurrentStep(0);
      return;
    }

    if (!description.trim()) {
      message.error("퀴즈 설명을 입력해 주세요.");
      setCurrentStep(0);
      return;
    }

    const invalidQuestionMessage = getInvalidQuestionMessage(questions);
    if (invalidQuestionMessage) {
      message.error(invalidQuestionMessage);
      setCurrentStep(1);
      return;
    }

    const status: QuizStatus =
      title.trim() && description.trim() && questions.length > 0
        ? "COMPLETED"
        : "DRAFT";

    const nextQuiz: PrelimQuiz = {
      id: initialValue?.id,
      kind: quizType,
      title,
      description,
      status,
      duration_seconds: durationSeconds,
      updatedAt: new Date().toLocaleString("ko-KR"),
      questions: normalizeQuestions(questions),
    };

    onSave(nextQuiz);
  };

  const renderStepContent = () => {
    if (currentStep === 0) {
      return (
        <Form form={metaForm} layout="vertical">
          <Form.Item
            label="퀴즈 제목"
            name="title"
            rules={[{ required: true, message: "퀴즈 제목을 입력해 주세요." }]}
          >
            <Input placeholder={`${quizTypeLabel} 제목`} />
          </Form.Item>

          <Form.Item
            label="제한시간"
            name="duration_seconds"
            initialValue={DEFAULT_PRELIM_QUIZ_DURATION_SECONDS}
            rules={[
              { required: true, message: "제한시간을 입력해 주세요." },
              { type: "integer", min: 1, message: "제한시간은 1초 이상의 정수여야 합니다." },
            ]}
          >
            <InputNumber
              min={1}
              precision={0}
              addonAfter="초"
              style={{ width: "100%" }}
            />
          </Form.Item>

          <Form.Item
            label="퀴즈 설명"
            name="description"
            rules={[{ required: true, message: "퀴즈 설명을 입력해 주세요." }]}
          >
            <Input.TextArea rows={5} placeholder="퀴즈 설명을 입력해 주세요." />
          </Form.Item>
        </Form>
      );
    }

    if (currentStep === 1) {
      return (
        <PrelimQuestionList
          questions={questions}
          onAdd={handleOpenAddQuestion}
          onEdit={handleOpenEditQuestion}
          onDelete={handleDeleteQuestion}
          onMoveUp={handleMoveUp}
          onMoveDown={handleMoveDown}
        />
      );
    }

    return (
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Card>
          <Space orientation="vertical" size={8} style={{ width: "100%" }}>
            <div>
              <Text type="secondary">퀴즈 종류</Text>
              <div><Text strong>{quizTypeLabel}</Text></div>
            </div>

            <div>
              <Text type="secondary">퀴즈 제목</Text>
              <div><Text strong>{metaForm.getFieldValue("title")}</Text></div>
            </div>

            <div>
              <Text type="secondary">퀴즈 설명</Text>
              <div><Text>{metaForm.getFieldValue("description")}</Text></div>
            </div>

            <div>
              <Text type="secondary">총 문항 수</Text>
              <div><Text strong>{questions.length}개</Text></div>
            </div>

            <div>
              <Text type="secondary">제한시간</Text>
              <div><Text strong>{metaForm.getFieldValue("duration_seconds") ?? DEFAULT_PRELIM_QUIZ_DURATION_SECONDS}초</Text></div>
            </div>

            <div>
              <Text type="secondary">총점</Text>
              <div><Text strong>{questions.reduce((sum, question) => sum + positiveIntegerOr(question.points, DEFAULT_PRELIM_QUESTION_POINTS), 0)}점</Text></div>
            </div>
          </Space>
        </Card>

        <Card title="등록된 문항 요약">
          <List
            dataSource={questions}
            locale={{ emptyText: "문항이 없습니다." }}
            renderItem={(item) => {
              const correctIndexes = item.choices
                .map((choice, index) => (choice.is_correct ? index + 1 : null))
                .filter((choiceNumber): choiceNumber is number => choiceNumber !== null);
              const correctText =
                correctIndexes.length > 0
                  ? correctIndexes.join(", ") + "번"
                  : "미지정";

              return (
                <List.Item>
                  <Space orientation="vertical" size={2} style={{ width: "100%" }}>
                    <Text strong>
                      {item.order_no}. {richTextToPlainText(item.question_text)}
                    </Text>
                    <Text type="secondary">정답: {correctText}</Text>
                    <Text type="secondary">배점: {positiveIntegerOr(item.points, DEFAULT_PRELIM_QUESTION_POINTS)}점</Text>
                  </Space>
                </List.Item>
              );
            }}
          />
        </Card>
      </Space>
    );
  };

  return (
    <>
      <Modal
        title={initialValue ? `${quizTypeLabel} 수정` : `${quizTypeLabel} 생성`}
        open={open}
        onCancel={onCancel}
        footer={null}
        width="min(1120px, calc(100vw - 32px))"
        destroyOnHidden
      >
        <Space orientation="vertical" size={20} style={{ width: "100%" }}>
          <Steps
            current={currentStep}
            items={[
              { title: "기본 정보" },
              { title: "문항 관리" },
              { title: "검토 및 저장" },
            ]}
          />

          <Divider style={{ margin: 0 }} />

          {renderStepContent()}

          <Divider style={{ margin: 0 }} />

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              {currentStep > 0 && (
                <Button onClick={handlePrev}>
                  이전
                </Button>
              )}
            </div>

            <Space>
              <Button onClick={onCancel}>취소</Button>

              {currentStep < 2 ? (
                <Button type="primary" onClick={handleNext}>
                  다음
                </Button>
              ) : (
                <Button type="primary" onClick={handleFinalSave}>
                  저장
                </Button>
              )}
            </Space>
          </div>
        </Space>
      </Modal>

      <PrelimQuestionStepForm
        open={questionModalOpen}
        initialValue={editingQuestion}
        onCancel={() => {
          setQuestionModalOpen(false);
          setEditingQuestion(null);
        }}
        onSubmit={handleSubmitQuestion}
      />
    </>
  );
}
