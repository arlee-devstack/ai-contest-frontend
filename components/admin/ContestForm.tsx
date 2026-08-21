"use client";

import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import localeData from "dayjs/plugin/localeData";
import weekday from "dayjs/plugin/weekday";
import {
  Alert,
  App,
  Button,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Switch,
  TimePicker,
  Upload,
} from "antd";
import { DeleteOutlined, DownloadOutlined, InboxOutlined, SwapOutlined } from "@ant-design/icons";
import { uploadContestPoster, type ContestWritePayload } from "@/lib/api/admin.client";
import type { ContestDetail, DescriptionFormat } from "@/lib/api/contests.client";
import RichTextEditor from "@/components/editor/RichTextEditor";

dayjs.extend(weekday);
dayjs.extend(localeData);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POSTER_MAX_SIZE = 15 * 1024 * 1024;
const POSTER_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]);

type ContestFormValues = {
  title: string;
  slug: string;
  is_active: boolean;
  summary?: string;
  description_format: DescriptionFormat;
  description?: string;
  opened_at?: Dayjs;
  registration_deadline_at?: Dayjs;
  has_preliminary: boolean;
  has_preliminary_labeling: boolean;
  preliminary_start_at?: Dayjs;
  preliminary_end_at?: Dayjs;
  preliminary_result_at?: Dayjs;
  preliminary_rules?: string;
  preliminary_labeling_url?: string;
  final_start_at?: Dayjs;
  final_end_at?: Dayjs;
  final_result_at?: Dayjs;
  final_rules?: string;
  uses_kubeflow: boolean;
  higher_is_better: boolean;
  submission_limit_count: number;
  submission_limit_reset_time?: Dayjs;
  terms_title?: string;
  terms_content?: string;
  terms_version?: string;
};

type ContestFormProps = {
  initialContest?: ContestDetail;
  submitting?: boolean;
  submitLabel: string;
  onSubmit: (payload: ContestWritePayload, kubeflowSampleFile?: File) => void;
  onCancel?: () => void;
};

function dateValue(value?: string) {
  return value ? dayjs(value) : undefined;
}

function toIso(value?: Dayjs) {
  return value ? value.toISOString() : null;
}

function timeValue(value?: string) {
  return dayjs(`2000-01-01 ${value || "00:00:00"}`, "YYYY-MM-DD HH:mm:ss");
}

function isBeforePrevious(current?: Dayjs, previous?: Dayjs) {
  return !!current && !!previous && current.isBefore(previous);
}

function disabledBefore(previous?: Dayjs) {
  return (current: unknown) => {
    if (!previous || !dayjs.isDayjs(current)) return false;
    return current.endOf("day").isBefore(previous.startOf("day"));
  };
}

function range(start: number, end: number) {
  return Array.from({ length: end - start }, (_, index) => start + index);
}

function disabledTimeBefore(previous?: Dayjs) {
  return (current?: unknown) => {
    if (!previous || !dayjs.isDayjs(current) || !current.isSame(previous, "day")) {
      return {};
    }

    const previousHour = previous.hour();
    const previousMinute = previous.minute();
    const previousSecond = previous.second();
    const currentHour = current.hour();
    const currentMinute = current.minute();

    return {
      disabledHours: () => range(0, previousHour),
      disabledMinutes: () =>
        currentHour === previousHour ? range(0, previousMinute) : [],
      disabledSeconds: () =>
        currentHour === previousHour && currentMinute === previousMinute
          ? range(0, previousSecond)
          : [],
    };
  };
}

function afterRule(
  form: ReturnType<typeof Form.useForm<ContestFormValues>>[0],
  previousName: keyof ContestFormValues,
  previousLabel: string
) {
  return {
    validator(_: unknown, value?: Dayjs) {
      const previous = form.getFieldValue(previousName) as Dayjs | undefined;
      if (isBeforePrevious(value, previous)) {
        return Promise.reject(new Error(`${previousLabel} 이후 시각을 선택해 주세요.`));
      }
      return Promise.resolve();
    },
  };
}

function initialValues(contest?: ContestDetail): ContestFormValues {
  return {
    title: contest?.title ?? "",
    slug: contest?.slug ?? "",
    is_active: contest?.isActive ?? true,
    summary: contest?.summary ?? "",
    description_format: contest?.descriptionFormat ?? "markdown",
    description: contest?.description ?? "",
    opened_at: dateValue(contest?.openedAt),
    registration_deadline_at: dateValue(contest?.registrationDeadlineAt),
    has_preliminary: contest?.hasPreliminary ?? true,
    has_preliminary_labeling:
      contest?.hasPreliminaryLabeling ?? Boolean(contest?.preliminaryLabelingUrl),
    preliminary_start_at: dateValue(contest?.preliminaryStartAt),
    preliminary_end_at: dateValue(contest?.preliminaryEndAt),
    preliminary_result_at: dateValue(contest?.preliminaryResultAt),
    preliminary_rules: contest?.preliminaryRules ?? "",
    preliminary_labeling_url: contest?.preliminaryLabelingUrl ?? "",
    final_start_at: dateValue(contest?.finalStartAt),
    final_end_at: dateValue(contest?.finalEndAt),
    final_result_at: dateValue(contest?.finalResultAt),
    final_rules: contest?.finalRules ?? "",
    uses_kubeflow: contest?.usesKubeflow ?? false,
    higher_is_better: contest?.higherIsBetter ?? true,
    submission_limit_count: contest?.submissionLimitCount ?? 5,
    submission_limit_reset_time: timeValue(contest?.submissionLimitResetTime),
    terms_title: contest?.termsTitle ?? "",
    terms_content: contest?.termsContent ?? "",
    terms_version: contest?.termsVersion ?? "1",
  };
}

function toPayload(values: ContestFormValues): ContestWritePayload {
  const hasPreliminary = values.has_preliminary;
  const hasPreliminaryLabeling =
    hasPreliminary && values.has_preliminary_labeling === true;

  return {
    slug: values.slug.trim(),
    title: values.title.trim(),
    summary: values.summary?.trim() || null,
    description: values.description?.trim() || null,
    description_format: values.description_format,
    opened_at: toIso(values.opened_at),
    registration_deadline_at: toIso(values.registration_deadline_at),
    has_preliminary: hasPreliminary,
    has_preliminary_labeling: hasPreliminaryLabeling,
    preliminary_start_at: hasPreliminary ? toIso(values.preliminary_start_at) : null,
    preliminary_end_at: hasPreliminary ? toIso(values.preliminary_end_at) : null,
    preliminary_result_at: hasPreliminary ? toIso(values.preliminary_result_at) : null,
    preliminary_rules: hasPreliminary ? values.preliminary_rules?.trim() || null : null,
    preliminary_labeling_url: hasPreliminaryLabeling
      ? values.preliminary_labeling_url?.trim() || null
      : null,
    final_start_at: toIso(values.final_start_at),
    final_end_at: toIso(values.final_end_at),
    final_result_at: toIso(values.final_result_at),
    final_rules: values.final_rules?.trim() || null,
    uses_kubeflow: values.uses_kubeflow,
    higher_is_better: values.higher_is_better,
    is_active: values.is_active,
    submission_limit_count: values.submission_limit_count ?? 5,
    submission_limit_reset_time:
      values.submission_limit_reset_time?.format("HH:mm:ss") ?? "00:00:00",
    terms_title: values.terms_title?.trim() || null,
    terms_content: values.terms_content?.trim() || null,
    terms_version: values.terms_version?.trim() || "1",
  };
}

export default function ContestForm({
  initialContest,
  submitting,
  submitLabel,
  onSubmit,
  onCancel,
}: ContestFormProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<ContestFormValues>();
  const [posterUrl, setPosterUrl] = useState<string | null>(initialContest?.posterUrl ?? null);
  const [posterPreview, setPosterPreview] = useState<string | null>(initialContest?.posterUrl ?? null);
  const [posterChanged, setPosterChanged] = useState(!initialContest);
  const [posterUploading, setPosterUploading] = useState(false);
  const [kubeflowSampleFile, setKubeflowSampleFile] = useState<File>();
  const description = Form.useWatch("description", form) ?? initialContest?.description ?? "";
  const termsContent =
    Form.useWatch("terms_content", form) ?? initialContest?.termsContent ?? "";
  const preliminaryRules =
    Form.useWatch("preliminary_rules", form) ?? initialContest?.preliminaryRules ?? "";
  const finalRules =
    Form.useWatch("final_rules", form) ?? initialContest?.finalRules ?? "";
  const hasPreliminary =
    Form.useWatch("has_preliminary", form) ?? initialContest?.hasPreliminary ?? true;
  const hasPreliminaryLabeling =
    Form.useWatch("has_preliminary_labeling", form) ??
    initialContest?.hasPreliminaryLabeling ??
    Boolean(initialContest?.preliminaryLabelingUrl);
  const usesKubeflow =
    Form.useWatch("uses_kubeflow", form) ?? initialContest?.usesKubeflow ?? false;
  const openedAt = Form.useWatch("opened_at", form);
  const registrationDeadlineAt = Form.useWatch("registration_deadline_at", form);
  const preliminaryStartAt = Form.useWatch("preliminary_start_at", form);
  const preliminaryEndAt = Form.useWatch("preliminary_end_at", form);
  const preliminaryResultAt = Form.useWatch("preliminary_result_at", form);
  const finalStartAt = Form.useWatch("final_start_at", form);
  const finalEndAt = Form.useWatch("final_end_at", form);
  const finalPrevious = hasPreliminary ? preliminaryResultAt : registrationDeadlineAt;

  useEffect(() => {
    return () => {
      if (posterPreview?.startsWith("blob:")) URL.revokeObjectURL(posterPreview);
    };
  }, [posterPreview]);

  const selectPoster = async (file: File) => {
    if (!POSTER_TYPES.has(file.type)) {
      message.error("PNG, JPG, JPEG, WebP, GIF 이미지만 업로드할 수 있습니다.");
      return;
    }
    if (file.size > POSTER_MAX_SIZE) {
      message.error("포스터 이미지는 15MB 이하만 업로드할 수 있습니다.");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPosterPreview(localPreview);
    setPosterUploading(true);
    try {
      const uploaded = await uploadContestPoster(file);
      setPosterUrl(uploaded.url);
      setPosterChanged(true);
      message.success("포스터를 업로드했습니다.");
    } catch (error) {
      setPosterPreview(posterUrl);
      message.error(error instanceof Error ? error.message : "포스터 업로드에 실패했습니다.");
    } finally {
      setPosterUploading(false);
    }
  };

  const removePoster = () => {
    setPosterUrl(null);
    setPosterPreview(null);
    setPosterChanged(true);
  };

  return (
    <Form<ContestFormValues>
      form={form}
      layout="vertical"
      initialValues={initialValues(initialContest)}
      onFinish={(values) => {
        const payload = toPayload(values);
        if (posterChanged) payload.poster_url = posterUrl;
        onSubmit(payload, values.uses_kubeflow ? kubeflowSampleFile : undefined);
      }}
    >
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Alert
          type="info"
          showIcon
          message="slug는 URL과 API 식별자에 사용됩니다."
          description="소문자 영문, 숫자, 하이픈만 사용할 수 있습니다. 예: astronomy-ai-2026, space-data-2026, satellite-imaging-2026"
        />

        <Form.Item
          name="title"
          label="대회명"
          rules={[{ required: true, message: "대회명을 입력해 주세요." }]}
        >
          <Input placeholder="천문우주 AI 경진대회" />
        </Form.Item>

        <Form.Item name="summary" label="대회 한 줄 소개">
          <Input.TextArea
            rows={2}
            maxLength={300}
            showCount
            placeholder="대회 목록과 상세 상단에 표시할 짧은 소개 문구를 입력하세요."
          />
        </Form.Item>

        <Form.Item label="대회 포스터" extra="PNG, JPG, JPEG, WebP, GIF · 최대 15MB">
          {posterPreview ? (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterPreview}
                alt="대회 포스터 미리보기"
                style={{ width: "100%", maxWidth: 420, maxHeight: 280, objectFit: "cover", borderRadius: 12, border: "1px solid #d9d9d9" }}
              />
              <Space wrap>
                <Upload
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                  showUploadList={false}
                  disabled={posterUploading || submitting}
                  beforeUpload={(file) => {
                    void selectPoster(file);
                    return Upload.LIST_IGNORE;
                  }}
                >
                  <Button icon={<SwapOutlined />} loading={posterUploading}>이미지 교체</Button>
                </Upload>
                <Button danger icon={<DeleteOutlined />} onClick={removePoster} disabled={posterUploading || submitting}>
                  포스터 제거
                </Button>
              </Space>
            </Space>
          ) : (
            <Upload.Dragger
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              showUploadList={false}
              disabled={posterUploading || submitting}
              beforeUpload={(file) => {
                void selectPoster(file);
                return Upload.LIST_IGNORE;
              }}
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">클릭하거나 이미지를 이곳에 끌어다 놓으세요.</p>
              <p className="ant-upload-hint">선택 즉시 업로드되며 저장 전 미리보기를 확인할 수 있습니다.</p>
            </Upload.Dragger>
          )}
        </Form.Item>

        <Form.Item
          name="slug"
          label="slug"
          rules={[
            { required: true, message: "slug를 입력해 주세요." },
            {
              pattern: SLUG_PATTERN,
              message: "소문자 영문, 숫자, 하이픈만 사용할 수 있습니다.",
            },
          ]}
        >
          <Input placeholder="astronomy-ai-2026" />
        </Form.Item>

        <Form.Item name="is_active" label="활성화" valuePropName="checked">
          <Switch />
        </Form.Item>

        <Form.Item name="description_format" label="설명 형식">
          <Select
            disabled
            options={[
              { label: "HTML", value: "html" },
            ]}
          />
        </Form.Item>

        <Form.Item name="description" label="대회 설명 / 규칙 / 안내문">
          <RichTextEditor
            value={description}
            onChange={(value) => {
              form.setFieldValue("description", value);
              form.setFieldValue("description_format", "html");
            }}
            minHeight={420}
          />
        </Form.Item>

        <Divider>대회별 약관</Divider>

        <Form.Item name="terms_title" label="약관 제목">
          <Input placeholder="경진대회 참가 약관" />
        </Form.Item>

        <Form.Item
          name="terms_version"
          label="약관 버전"
          rules={[{ required: true, message: "약관 버전을 입력해 주세요." }]}
        >
          <Input placeholder="1" />
        </Form.Item>

        <Form.Item name="terms_content" label="약관 내용">
          <RichTextEditor
            value={termsContent}
            onChange={(value) => {
              form.setFieldValue("terms_content", value);
            }}
            minHeight={320}
          />
        </Form.Item>

        <Space wrap size={12} style={{ width: "100%" }}>
          <Form.Item name="opened_at" label="대회 오픈">
            <DatePicker showTime />
          </Form.Item>
          <Form.Item
            name="registration_deadline_at"
            label="참가 신청 마감"
            dependencies={["opened_at"]}
            rules={[afterRule(form, "opened_at", "대회 오픈")]}
          >
            <DatePicker
              showTime
              disabledDate={disabledBefore(openedAt)}
              disabledTime={disabledTimeBefore(openedAt)}
            />
          </Form.Item>
        </Space>

        <Form.Item name="has_preliminary" label="예선 진행" valuePropName="checked">
          <Switch />
        </Form.Item>

        {hasPreliminary ? (
          <>
            <Form.Item name="preliminary_rules" label="예선 안내 / 규칙">
              <RichTextEditor
                value={preliminaryRules}
                onChange={(value) => {
                  form.setFieldValue("preliminary_rules", value);
                }}
                minHeight={320}
              />
            </Form.Item>

            <Form.Item
              name="has_preliminary_labeling"
              label="레이블링 사용 여부"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            {hasPreliminaryLabeling ? (
              <Form.Item
                name="preliminary_labeling_url"
                label="레이블링 URL"
                rules={[
                  { required: true, message: "레이블링 URL을 입력해 주세요." },
                  { type: "url", message: "올바른 URL을 입력해 주세요." },
                ]}
              >
                <Input placeholder="https://label.example.com/contests/wheat-2026" />
              </Form.Item>
            ) : null}
          </>
        ) : null}

        {hasPreliminary ? (
          <Space wrap size={12} style={{ width: "100%" }}>
            <Form.Item
              name="preliminary_start_at"
              label="예선 시작"
              dependencies={["registration_deadline_at"]}
              rules={[afterRule(form, "registration_deadline_at", "참가 신청 마감")]}
            >
              <DatePicker
                showTime
                disabledDate={disabledBefore(registrationDeadlineAt)}
                disabledTime={disabledTimeBefore(registrationDeadlineAt)}
              />
            </Form.Item>
            <Form.Item
              name="preliminary_end_at"
              label="예선 마감"
              dependencies={["preliminary_start_at"]}
              rules={[afterRule(form, "preliminary_start_at", "예선 시작")]}
            >
              <DatePicker
                showTime
                disabledDate={disabledBefore(preliminaryStartAt)}
                disabledTime={disabledTimeBefore(preliminaryStartAt)}
              />
            </Form.Item>
            <Form.Item
              name="preliminary_result_at"
              label="예선 결과 발표"
              dependencies={["preliminary_end_at"]}
              rules={[afterRule(form, "preliminary_end_at", "예선 마감")]}
            >
              <DatePicker
                showTime
                disabledDate={disabledBefore(preliminaryEndAt)}
                disabledTime={disabledTimeBefore(preliminaryEndAt)}
              />
            </Form.Item>
          </Space>
        ) : null}

        <Space wrap size={12} style={{ width: "100%" }}>
          <Form.Item
            name="final_start_at"
            label="본선 시작"
            dependencies={["registration_deadline_at", "preliminary_result_at"]}
            rules={[
              {
                validator(_: unknown, value?: Dayjs) {
                  if (isBeforePrevious(value, finalPrevious)) {
                    return Promise.reject(
                      new Error(
                        `${hasPreliminary ? "예선 결과 발표" : "참가 신청 마감"} 이후 시각을 선택해 주세요.`
                      )
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <DatePicker
              showTime
              disabledDate={disabledBefore(finalPrevious)}
              disabledTime={disabledTimeBefore(finalPrevious)}
            />
          </Form.Item>
          <Form.Item
            name="final_end_at"
            label="본선 마감"
            dependencies={["final_start_at"]}
            rules={[afterRule(form, "final_start_at", "본선 시작")]}
          >
            <DatePicker
              showTime
              disabledDate={disabledBefore(finalStartAt)}
              disabledTime={disabledTimeBefore(finalStartAt)}
            />
          </Form.Item>
          <Form.Item
            name="final_result_at"
            label="본선 결과 발표"
            dependencies={["final_end_at"]}
            rules={[afterRule(form, "final_end_at", "본선 마감")]}
          >
            <DatePicker
              showTime
              disabledDate={disabledBefore(finalEndAt)}
              disabledTime={disabledTimeBefore(finalEndAt)}
            />
          </Form.Item>
        </Space>

        <Form.Item name="final_rules" label="본선 안내 / 규칙">
          <RichTextEditor
            value={finalRules}
            onChange={(value) => {
              form.setFieldValue("final_rules", value);
            }}
            minHeight={320}
          />
        </Form.Item>

        <Divider>본선 Pipeline</Divider>

        <Form.Item
          name="uses_kubeflow"
          label="Pipeline 사용"
          valuePropName="checked"
          extra="비활성화하여 저장하면 서버에 저장된 샘플 파일 정보도 초기화됩니다."
        >
          <Switch onChange={(checked) => { if (!checked) setKubeflowSampleFile(undefined); }} />
        </Form.Item>

        {usesKubeflow ? (
          <Form.Item label="Pipeline 샘플 파일" extra="빈 파일은 업로드할 수 없으며 최대 크기는 50MB입니다.">
            {initialContest?.kubeflowSampleFilename ? (
              <Alert
                type="success"
                showIcon
                message={"업로드된 파일: " + initialContest.kubeflowSampleFilename}
                action={initialContest.kubeflowSampleFileUrl ? (
                  <Button size="small" icon={<DownloadOutlined />} href={initialContest.kubeflowSampleFileUrl} target="_blank" rel="noopener noreferrer">
                    다운로드
                  </Button>
                ) : undefined}
                style={{ marginBottom: 12 }}
              />
            ) : null}
            <Upload.Dragger
              maxCount={1}
              fileList={kubeflowSampleFile ? [{ uid: "kubeflow-sample", name: kubeflowSampleFile.name, size: kubeflowSampleFile.size, type: kubeflowSampleFile.type }] : []}
              beforeUpload={(file) => {
                if (!file.name.trim()) { message.error("파일명이 없는 파일은 업로드할 수 없습니다."); return Upload.LIST_IGNORE; }
                if (file.size === 0) { message.error("빈 파일은 업로드할 수 없습니다."); return Upload.LIST_IGNORE; }
                if (file.size > 50 * 1024 * 1024) { message.error("Pipeline 샘플 파일은 50MB 이하만 업로드할 수 있습니다."); return Upload.LIST_IGNORE; }
                setKubeflowSampleFile(file);
                return false;
              }}
              onRemove={() => { setKubeflowSampleFile(undefined); return true; }}
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">샘플 파일을 선택하거나 이곳에 끌어다 놓으세요.</p>
              <p className="ant-upload-hint">{initialContest ? "수정 저장 후 선택한 파일이 업로드됩니다." : "대회 생성 후 선택한 파일이 자동으로 업로드됩니다."}</p>
            </Upload.Dragger>
          </Form.Item>
        ) : null}

        <Divider>채점 / 리더보드</Divider>

        <Form.Item
          name="higher_is_better"
          label="점수 정렬 기준"
          extra="예: Accuracy·F1처럼 높을수록 좋은 지표는 켜고, RMSE·MAE처럼 낮을수록 좋은 지표는 끄세요."
          valuePropName="checked"
        >
          <Switch checkedChildren="높을수록 좋음" unCheckedChildren="낮을수록 좋음" />
        </Form.Item>

        <Space wrap size={12} style={{ width: "100%" }}>
          <Form.Item
            name="submission_limit_count"
            label="제출 제한 횟수"
            rules={[{ required: true, message: "제출 제한 횟수를 입력해 주세요." }]}
          >
            <InputNumber min={1} max={100} />
          </Form.Item>
          <Form.Item name="submission_limit_reset_time" label="초기화 시각">
            <TimePicker format="HH:mm:ss" />
          </Form.Item>
        </Space>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          {onCancel ? <Button onClick={onCancel}>취소</Button> : null}
          <Button type="primary" htmlType="submit" loading={submitting || posterUploading} disabled={posterUploading}>
            {submitLabel}
          </Button>
        </div>
      </Space>
    </Form>
  );
}
