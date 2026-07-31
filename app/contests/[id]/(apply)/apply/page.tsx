"use client";

import type { UploadFile } from "antd/es/upload/interface";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  App,
  Button,
  Card,
  Divider,
  Form,
  Input,
  Space,
  Typography,
  Upload,
  Steps,
  Checkbox,
  Skeleton,
} from "antd";
import type { UploadProps } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { checkTeamName, checkMemberEmail, submitApplicationForm } from "@/lib/api/apply.client";
import {
  getApiErrorCode,
  getBlockedParticipantEmails,
  isBlocklistError,
  showApiError,
} from "@/lib/api/errors";
import { useMe } from "@/lib/queries/useMe";
import { agreeContestTerms, getContestTerms } from "@/lib/api/contests.client";
import { useContest } from "@/lib/queries/useContest";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { LoginRequired } from "@/components/auth/RouteGuards";
import ErrorState from "@/components/errors/ErrorState";

type Member = {
  name: string;
  school: string;
  email: string;
  phone: string;
  verified?: boolean;
  certificate_files?: UploadFile[]; // ✅ fileList를 폼에 저장
};

type ApplyForm = {
  teamName: string;
  leader: Member; // ✅ leader는 반드시 존재해야 함
  members?: Member[];
  contestTermsAgreement?: boolean;
};

type UploadEvent = {
  fileList?: UploadFile[];
};

const applyFormValidateMessages = {
  required: "${label}을(를) 입력해 주세요.",
  types: {
    email: "${label} 형식이 올바르지 않습니다.",
  },
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatPhoneNumber(value?: string) {
  const rawValue = String(value ?? "");
  const digits = rawValue
    .replace(/\D/g, "")
    .slice(0, 11);

  if (digits.length === 3 && rawValue.endsWith("-")) {
    return `${digits}-`;
  }
  if (digits.length <= 3) return digits;
  if (digits.length === 7 && rawValue.endsWith("-")) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}-`;
  }
  if (digits.length <= 7) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

const normFileList = (event: UploadFile[] | UploadEvent): UploadFile[] => {
  if (Array.isArray(event)) return event;
  return event.fileList ?? [];
};

const fileFromFileList = (fileList?: UploadFile[]): File | null => {
  const f = fileList?.[0]?.originFileObj;
  return f instanceof File ? f : null;
};

function ApplyPageContent() {
  const { message } = App.useApp();
  const { id: rawId } = useParams<{ id: string }>();
  const contestId = Number.parseInt(rawId, 10);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [form] = Form.useForm<ApplyForm>();
  const [step, setStep] = useState(0);

  const { data: me, isLoading: meLoading } = useMe();
  const { data: contest, isLoading: contestLoading } = useContest(contestId);
  const { data: terms, isLoading: termsLoading, refetch: refetchTerms } = useQuery({
    queryKey: ["contest-terms", contestId],
    queryFn: () => getContestTerms(contestId),
    enabled: Number.isInteger(contestId) && contestId > 0,
    retry: 1,
  });
  const phases = useContestPhases(contest);
  const isAdmin = me?.role === "ADMIN";

  // ✅ leader 객체 강제 생성 + 이메일 주입
  useEffect(() => {
    const email = me?.user?.email?.trim();
    if (!email) return;

    const curLeader = form.getFieldValue("leader") || {};
    form.setFieldsValue({
      leader: {
        name: curLeader.name ?? "",
        school: curLeader.school ?? "",
        email,
        phone: curLeader.phone ?? "",
        certificate_files: curLeader.certificate_files ?? [],
        verified: curLeader.verified,
      },
    });
  }, [me?.user?.email, form]);

  const [teamNameVerified, setTeamNameVerified] = useState(false);
  const [teamNameAvailable, setTeamNameAvailable] = useState<boolean | null>(null);

  const onTeamNameChange = () => {
    setTeamNameVerified(false);
    setTeamNameAvailable(null);
  };

  const teamNameMut = useMutation({
    mutationFn: async () => {
      const name = form.getFieldValue("teamName")?.trim();
      if (!name) throw new Error("팀 이름을 입력해 주세요.");
      return checkTeamName(contestId, name);
    },
    onSuccess: (res) => {
      if (!res.available) {
        setTeamNameVerified(false);
        setTeamNameAvailable(false);
        message.error("이미 사용 중인 팀 이름입니다.");
        return;
      }
      setTeamNameVerified(true);
      setTeamNameAvailable(true);
      message.success("사용 가능한 팀 이름입니다.");
    },
    onError: (error: unknown) =>
      message.error(getErrorMessage(error, "팀 이름 확인에 실패했습니다.")),
  });

  const memberVerifyMut = useMutation({
    mutationFn: async (idx: number) => {
      const email = form.getFieldValue(["members", idx, "email"])?.trim();
      if (!email) throw new Error("이메일을 입력해 주세요.");
      return { idx, res: await checkMemberEmail(contestId, email) };
    },
    onSuccess: ({ idx, res }) => {
      if (!res.available) {
        form.setFieldValue(["members", idx, "verified"], false);
        message.error("등록할 수 없는 사용자입니다.");
        return;
      }
      form.setFieldValue(["members", idx, "verified"], true);
      message.success("가입 확인 완료");
    },
  });

  const consentMut = useMutation({
    mutationFn: () => agreeContestTerms(contestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["contest-terms", contestId] });
      message.success("대회 약관에 동의했습니다.");
    },
  });

  const submitMut = useMutation({
    mutationFn: (payload: FormData) => submitApplicationForm(contestId, payload),
    onSuccess: () => {
      message.success("참가 신청이 제출되었습니다.");
      router.push(`/contests/${contestId}`);
    },
  });

  const members = Form.useWatch("members", form) || [];
  const leaderEmail = Form.useWatch(["leader", "email"], form);
  const leaderFileList = Form.useWatch(["leader", "certificate_files"], form) as UploadFile[] | undefined;
  const contestTermsAgreement = Form.useWatch("contestTermsAgreement", form);
  const contestTermsRequired = terms?.required === true && terms.agreed !== true;

  const leaderFile = useMemo(() => fileFromFileList(leaderFileList), [leaderFileList]);
  const leaderEmailOk = !!leaderEmail?.trim();

  const memberAllOk = members.every((member) => {
    if (!member?.email?.trim()) return false;
    if (member.verified !== true) return false;
    if (!fileFromFileList(member.certificate_files)) return false;
    return true;
  });

  const nextDisabled =
    contestLoading ||
    termsLoading ||
    (!isAdmin && !phases.canApply) ||
    meLoading ||
    !leaderEmailOk ||
    !teamNameVerified ||
    !leaderFile ||
    (members.length > 0 && !memberAllOk) ||
    submitMut.isPending ||
    teamNameMut.isPending ||
    memberVerifyMut.isPending;

  const submitDisabled =
    contestLoading ||
    termsLoading ||
    (!isAdmin && !phases.canApply) ||
    meLoading ||
    (contestTermsRequired && !contestTermsAgreement) ||
    submitMut.isPending ||
    consentMut.isPending;

  const uploadProps: UploadProps = {
    beforeUpload: () => false,
    maxCount: 1,
  };

  const buildFormData = (values: ApplyForm) => {
    const fd = new FormData();
    const teamName = values.teamName?.trim();
    if (!teamName) throw new Error("팀 이름이 비어있습니다.");

    fd.append("team_name", teamName);

    const payloadMembers = [
      {
        email: values.leader.email.trim(),
        display_name: values.leader.name,
        phone: values.leader.phone,
        school: values.leader.school,
        member_type: "LEADER",
      },
      ...(values.members ?? []).map((m) => ({
        email: m.email.trim(),
        display_name: m.name,
        phone: m.phone,
        school: m.school,
        member_type: "MEMBER",
      })),
    ];
    fd.append("members_json", JSON.stringify(payloadMembers));

    const leaderF = fileFromFileList(values.leader.certificate_files);
    if (!leaderF) throw new Error("팀장 증명서를 업로드해 주세요.");
    fd.append("certificate_files", leaderF, leaderF.name);

    for (const m of values.members ?? []) {
      const mf = fileFromFileList(m.certificate_files);
      if (!mf) throw new Error("팀원 증명서를 업로드해 주세요.");
      fd.append("certificate_files", mf, mf.name);
    }

    return fd;
  };

  // ✅ 핵심: onFinish(values)에 기대지 말고, 제출 순간 폼에서 다시 읽기
  const onFinish = async () => {
    if (!isAdmin && !phases.canApply) {
      return message.error("참가 신청 기간이 종료되었습니다.");
    }

    const values = form.getFieldsValue(true) as ApplyForm;

    // 디버그용(원하면 지워도 됨)
    // console.log("SNAPSHOT", values, values?.leader, values?.leader?.certificate_files);

    if (!teamNameVerified) return message.error("팀 이름 중복 확인을 완료해 주세요.");

    const total = 1 + (values.members?.length || 0);
    if (total < 1 || total > 3) return message.error("팀 인원은 1~3명이어야 합니다.");

    if (!values.leader?.email?.trim()) return message.error("팀장 이메일이 없습니다.");
    if (!fileFromFileList(values.leader?.certificate_files)) {
      return message.error("팀장 재학/휴학 증명서를 업로드해 주세요.");
    }

    if ((values.members?.length || 0) > 0) {
      const bad = values.members!.find((member) => member.verified !== true);
      if (bad) return message.error("팀원 이메일 가입 확인을 완료해 주세요.");

      const missing = values.members!.find(
        (member) => !fileFromFileList(member.certificate_files)
      );
      if (missing) return message.error("팀원 재학/휴학 증명서를 업로드해 주세요.");
    }

    if (contestTermsRequired && values.contestTermsAgreement !== true) {
      return message.error("대회 약관 동의가 필요합니다.");
    }

    try {
      if (contestTermsRequired) {
        await consentMut.mutateAsync();
      }

      const fd = buildFormData(values);
      await submitMut.mutateAsync(fd);
    } catch (error: unknown) {
      if (getApiErrorCode(error) === "CONTEST_TERMS_CONSENT_REQUIRED") {
        await refetchTerms();
        setStep(1);
        message.warning("경진대회 약관 동의가 필요합니다.");
        return;
      }

      if (isBlocklistError(error)) {
        const blockedEmails = getBlockedParticipantEmails(error);
        if (blockedEmails.length > 0) {
          const blocked = new Set(blockedEmails);
          const fields: Parameters<typeof form.setFields>[0] = [];
          if (blocked.has(values.leader.email.trim().toLowerCase())) {
            fields.push({ name: ["leader", "email"], errors: ["이 팀장은 참가 차단 대상입니다."] });
          }
          (values.members ?? []).forEach((member, index) => {
            if (blocked.has(member.email.trim().toLowerCase())) {
              fields.push({ name: ["members", index, "email"], errors: ["이 팀원은 참가 차단 대상입니다."] });
            }
          });
          form.setFields(fields);
          setStep(0);
          message.error("참가가 제한된 팀원: " + blockedEmails.join(", "));
          return;
        }

        message.error("팀원 중 참가가 제한된 사용자가 있습니다. 관리자에게 문의해 주세요.");
        return;
      }

      showApiError(message, error, "제출에 실패했습니다.");
    }
  };

  const goNext = async () => {
    if (!isAdmin && !phases.canApply) {
      return message.error("참가 신청 기간이 종료되었습니다.");
    }

    try {
      await form.validateFields([
        ["teamName"],
        ["leader", "name"],
        ["leader", "school"],
        ["leader", "email"],
        ["leader", "phone"],
        ["leader", "certificate_files"],
      ]);

      setStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      message.error("필수 항목을 먼저 입력/업로드해 주세요.");
    }
  };

  const goPrev = () => {
    setStep(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (contestLoading) {
    return (
      <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  if (contest && !isAdmin && !phases.canApply) {
    return (
      <ErrorState
        status="403"
        title="참가 신청 기간이 아닙니다"
        description="참가 신청 기한이 마감되어 신청서를 제출할 수 없습니다."
        primaryHref={`/contests/${contestId}`}
        primaryLabel="대회 개요"
      />
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <Typography.Title level={3}>경진대회 참가 신청</Typography.Title>

      <Card style={{ marginBottom: 16 }}>
        <Steps current={step} items={[{ title: "참가 신청" }, { title: "약관 동의" }]} />
      </Card>

      <Card>
        <Form
          form={form}
          layout="vertical"
          validateMessages={applyFormValidateMessages}
          onFinish={onFinish}
          preserve={true} // ✅ Step 전환해도 값 유지
          initialValues={{
            teamName: "",
            contestTermsAgreement: false,
            members: [],
            leader: {
              name: "",
              school: "",
              email: "",
              phone: "",
              certificate_files: [],
              verified: undefined,
            },
          }}
        >
          {step === 0 && (
            <>
              <Form.Item label="팀 이름" required>
                <Space.Compact style={{ width: "100%" }}>
                  <Form.Item
                    name="teamName"
                    noStyle
                    rules={[{ required: true, message: "팀 이름을 입력해 주세요." }]}
                  >
                    <Input placeholder="팀 이름" onChange={onTeamNameChange} />
                  </Form.Item>

                  <Button
                    onClick={() => teamNameMut.mutate()}
                    loading={teamNameMut.isPending}
                    disabled={teamNameVerified}
                  >
                    중복 확인
                  </Button>
                </Space.Compact>

                <div style={{ marginTop: 8 }}>
                  <Typography.Text
                    type={
                      teamNameAvailable === true
                        ? "success"
                        : teamNameAvailable === false
                        ? "danger"
                        : "secondary"
                    }
                  >
                    {teamNameAvailable === true
                      ? "사용 가능"
                      : teamNameAvailable === false
                      ? "사용 불가"
                      : "미확인"}
                  </Typography.Text>

                  {teamNameVerified && (
                    <Typography.Text style={{ marginLeft: 8 }} type="secondary">
                      (팀 이름을 변경하면 다시 확인해야 합니다)
                    </Typography.Text>
                  )}
                </div>
              </Form.Item>

              <Divider>팀장 정보</Divider>

              <Form.Item name={["leader", "name"]} label="이름" rules={[{ required: true }]}>
                <Input />
              </Form.Item>

              <Form.Item name={["leader", "school"]} label="학교" rules={[{ required: true }]}>
                <Input />
              </Form.Item>

              <Form.Item name={["leader", "email"]} label="이메일" rules={[{ required: true }]}>
                <Input disabled />
              </Form.Item>

              <Form.Item
                name={["leader", "phone"]}
                label={
                  <span>
                    연락처{" "}
                    <Typography.Text type="secondary">
                      (예: 010-XXXX-XXXX)
                    </Typography.Text>
                  </span>
                }
                normalize={formatPhoneNumber}
                rules={[
                  { required: true, message: "연락처를 입력해 주세요." },
                  {
                    pattern: /^010-\d{4}-\d{4}$/,
                    message: "010-XXXX-XXXX 형식으로 입력해 주세요.",
                  },
                ]}
              >
                <Input
                  placeholder="010-XXXX-XXXX"
                  inputMode="tel"
                  maxLength={13}
                />
              </Form.Item>

              <Form.Item
                label="재학/휴학 증명서 (팀장)"
                name={["leader", "certificate_files"]}
                valuePropName="fileList"
                getValueFromEvent={normFileList}
                rules={[
                  {
                    validator: (_, fileList: UploadFile[]) =>
                      fileList?.length
                        ? Promise.resolve()
                        : Promise.reject(new Error("팀장 증명서를 업로드해 주세요.")),
                  },
                ]}
              >
                <Upload {...uploadProps}>
                  <Button>업로드</Button>
                </Upload>
              </Form.Item>

              <Divider>팀원 추가 (최대 2명)</Divider>

              <Form.List name="members">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field) => {
                      const verified = form.getFieldValue(["members", field.name, "verified"]);
                      return (
                        <Card key={field.key} style={{ marginBottom: 12 }}>
                          <Space orientation="vertical" style={{ width: "100%" }}>
                            <Space style={{ justifyContent: "space-between", width: "100%" }}>
                              <Typography.Text strong>팀원</Typography.Text>
                              <Button danger onClick={() => remove(field.name)}>
                                삭제
                              </Button>
                            </Space>

                            <Form.Item name={[field.name, "name"]} label="이름" rules={[{ required: true }]}>
                              <Input />
                            </Form.Item>

                            <Form.Item name={[field.name, "school"]} label="학교" rules={[{ required: true }]}>
                              <Input />
                            </Form.Item>

                            <Form.Item
                              label="이메일"
                              required
                              tooltip="회원가입된 이메일만 등록할 수 있습니다."
                            >
                              <Space.Compact style={{ width: "100%" }}>
                                <Form.Item
                                  name={[field.name, "email"]}
                                  noStyle
                                  rules={[
                                    { required: true, message: "이메일을 입력해 주세요." },
                                    { type: "email", message: "이메일 형식이 올바르지 않습니다." },
                                  ]}
                                >
                                  <Input
                                    placeholder="가입된 이메일만 가능"
                                    onChange={() =>
                                      form.setFieldValue(["members", field.name, "verified"], false)
                                    }
                                  />
                                </Form.Item>

                                <Button
                                  onClick={() => memberVerifyMut.mutate(field.name)}
                                  loading={
                                    memberVerifyMut.isPending &&
                                    memberVerifyMut.variables === field.name
                                  }
                                  disabled={!!verified}
                                >
                                  가입 확인
                                </Button>
                              </Space.Compact>

                              <div style={{ marginTop: 8 }}>
                                <Typography.Text type={verified ? "success" : "secondary"}>
                                  {verified ? "확인됨" : "미확인"}
                                </Typography.Text>
                              </div>
                            </Form.Item>

                            <Form.Item
                              name={[field.name, "phone"]}
                              label={
                                <span>
                                  연락처{" "}
                                  <Typography.Text type="secondary">
                                    (예: 010-XXXX-XXXX)
                                  </Typography.Text>
                                </span>
                              }
                              normalize={formatPhoneNumber}
                              rules={[
                                {
                                  required: true,
                                  message: "연락처를 입력해 주세요.",
                                },
                                {
                                  pattern: /^010-\d{4}-\d{4}$/,
                                  message:
                                    "010-XXXX-XXXX 형식으로 입력해 주세요.",
                                },
                              ]}
                            >
                              <Input
                                placeholder="010-XXXX-XXXX"
                                inputMode="tel"
                                maxLength={13}
                              />
                            </Form.Item>

                            <Form.Item
                              label="재학/휴학 증명서 (팀원)"
                              name={[field.name, "certificate_files"]}
                              valuePropName="fileList"
                              getValueFromEvent={normFileList}
                              rules={[
                                {
                                  validator: (_, fileList: UploadFile[]) =>
                                    fileList?.length
                                      ? Promise.resolve()
                                      : Promise.reject(new Error("팀원 증명서를 업로드해 주세요.")),
                                },
                              ]}
                            >
                              <Upload {...uploadProps}>
                                <Button>업로드</Button>
                              </Upload>
                            </Form.Item>

                            <Form.Item name={[field.name, "verified"]} hidden>
                              <Input />
                            </Form.Item>
                          </Space>
                        </Card>
                      );
                    })}

                    <Button
                      type="dashed"
                      block
                      onClick={() => {
                        const current = form.getFieldValue("members") || [];
                        if (current.length >= 2) return message.warning("팀원은 최대 2명까지 추가할 수 있습니다.");
                        add({ verified: false, certificate_files: [] });
                      }}
                    >
                      팀원 추가
                    </Button>
                  </>
                )}
              </Form.List>

              <Divider />

              <Space>
                <Button onClick={() => router.back()}>취소</Button>
                <Button type="primary" onClick={goNext} disabled={nextDisabled}>
                  다음
                </Button>
              </Space>
            </>
          )}

          {step === 1 && (
            <>
              {terms?.required ? (
                <>
                  <b>[{terms.title || "경진대회 약관"}]</b>
                  <div
                    className="notice-editor-content"
                    style={{
                      marginTop: 8,
                      lineHeight: 1.7,
                      border: "1px solid #f0f0f0",
                      borderRadius: 6,
                      padding: 12,
                    }}
                    dangerouslySetInnerHTML={{ __html: terms.content ?? "" }}
                  />
                  <Typography.Text type="secondary">버전: {terms.version}</Typography.Text>

                  {terms.agreed ? (
                    <Alert
                      type="success"
                      showIcon
                      style={{ marginTop: 12 }}
                      message={`이미 동의한 약관입니다${terms.agreed_at ? ` (${terms.agreed_at})` : ""}.`}
                    />
                  ) : (
                    <Form.Item
                      name="contestTermsAgreement"
                      valuePropName="checked"
                      style={{ marginTop: 12 }}
                      rules={[
                        {
                          validator: (_, value) =>
                            value
                              ? Promise.resolve()
                              : Promise.reject(new Error("대회 약관에 동의해 주세요.")),
                        },
                      ]}
                    >
                      <Checkbox>위 약관에 동의합니다. (필수)</Checkbox>
                    </Form.Item>
                  )}
                </>
              ) : (
                <Alert type="info" showIcon message="이 대회는 별도 약관 동의가 필요하지 않습니다." />
              )}

              <Divider />

              <Space>
                <Button onClick={goPrev} disabled={submitMut.isPending || consentMut.isPending}>
                  이전
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  disabled={submitDisabled}
                  loading={submitMut.isPending || consentMut.isPending}
                >
                  제출
                </Button>
              </Space>
            </>
          )}
        </Form>
      </Card>
    </div>
  );
}

export default function ApplyPage() {
  return (
    <LoginRequired>
      <ApplyPageContent />
    </LoginRequired>
  );
}
