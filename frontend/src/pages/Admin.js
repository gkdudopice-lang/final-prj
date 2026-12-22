import React, { useEffect, useMemo, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import styled from "styled-components";

import megaphoneIcon from "../assets/icons/megaphone.svg";
import bookIcon from "../assets/icons/book.svg";
import searchIcon from "../assets/icons/search.svg";
import Input from "../components/Input";
import Modal from "../components/Modal";
import Btn from "../components/Btn";
import PageShell from "../components/pagedesign/PageShell";
import Panel from "../components/pagedesign/Panel";
import SectionTitle from "../components/pagedesign/SectionTitle";
import Divider from "../components/pagedesign/Divider";
import AxiosApi from "../api/AxiosApi";

const MAX_PDF_MB = 20;
const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;

const statusToKorean = (status) => {
  switch (status) {
    case "PENDING":
      return "대기";
    case "APPROVED":
      return "채택";
    case "REJECTED":
      return "반려";
    default:
      return status;
  }
};
const NOTICE_CATEGORIES = ["전체", "공지", "안내", "업데이트", "이벤트"];
const PROPOSAL_STATUSES = ["전체", "대기", "채택", "반려"];

const initialNotices = [
  {
    id: 1,
    category: "공지",
    title: "[공지] 시즌 1 운영 및 시나리오 제안 안내",
    content:
      "유저 여러분의 시나리오 제안을 받고 있습니다. 채택된 시나리오는 검수 후 정식 게임에 반영됩니다.",
    pinned: true,
    author: "관리자",
    date: "오늘",
    pdf: null,
  },
  {
    id: 2,
    category: "안내",
    title: "[안내] 게임 진행 수칙 및 룰북 가이드",
    content: "기본 진행 방식과 질문 규칙 안내입니다.",
    pinned: true,
    author: "관리자",
    date: "어제",
    pdf: null,
  },
];

const formatFileSize = (bytes = 0) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getShortDate = () => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${mm}.${dd}`;
};

/* 백틱 CSS 아이콘 컴포넌트 */
const BoardIconBadge = styled.span`
  display: inline-block;
  width: ${({ $size = 22 }) => `${$size}px`};
  height: ${({ $size = 22 }) => `${$size}px`};
  flex-shrink: 0;
  background-color: currentColor;
  mask-image: ${({ $src }) => ($src ? `url("${$src}")` : "none")};
  mask-size: contain;
  mask-position: center;
  mask-repeat: no-repeat;
`;

const BoardIcon = ({ src, size = 22 }) => (
  <BoardIconBadge aria-hidden="true" $src={src} $size={size} />
);

const AdminWrapper = styled.div`
  width: 100%;
  max-width: 1040px;
  min-height: 100%;
  margin: 0 auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  color: var(--text);
  font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;

  .admin-panel {
    display: flex;
    flex-direction: column;
    padding: 28px 24px 36px;
    gap: 18px;
  }

  .admin-header {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding-bottom: 24px;
    background: linear-gradient(
        90deg,
        transparent,
        var(--border-strong),
        var(--text-2),
        var(--border-strong),
        transparent
      )
      center bottom / 100% 1px no-repeat;
  }

  .admin-title-group {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .admin-title-group h2 {
    margin: 0;
    color: var(--text);
    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(24px, 2.2vw, 32px);
    font-weight: 700;
    letter-spacing: -0.8px;
    white-space: nowrap;
    text-shadow: 0 2px 3px var(--shadow);
  }

  .admin-badge {
    padding: 3px 9px;
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    background: var(--primary-soft);
    color: var(--text);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
  }

  .admin-divider {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 160px;
    height: 32px;
    transform: translate(-50%, 50%);
    pointer-events: none;
  }

  .admin-main-tabs {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .admin-main-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 14px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--text-2);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .admin-main-tab.is-active {
    background: var(--primary);
    border-color: var(--text-2);
    color: var(--text);
  }

  .admin-count-pill {
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--surface);
    font-size: 11px;
    color: var(--text);
  }

  .admin-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding-top: 4px;
  }

  .admin-sub-tabs {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .admin-chip {
    padding: 5px 12px;
    border: 1px solid var(--border-soft);
    border-radius: 999px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .admin-chip.is-active {
    border-color: var(--border-strong);
    background: var(--surface-2);
    color: var(--text);
    font-weight: 600;
  }

  .admin-toolbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    justify-content: flex-end;
    min-width: 240px;
  }

  .admin-search {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 200px;
    flex: 0 1 260px;
    padding: 4px 10px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--surface);
    box-shadow: inset 0 0 0 2px var(--bg);
  }

  .admin-search input {
    flex: 1;
    min-width: 0;
    padding: 6px 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
    box-shadow: none;
  }

  .admin-write-btn {
    flex-shrink: 0;
    padding: 8px 14px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--primary);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: filter 0.2s ease;
  }

  .admin-write-btn:hover {
    filter: brightness(1.1);
  }

  .admin-list {
    display: flex;
    flex-direction: column;
  }

  .admin-list::after {
    content: "";
    display: block;
    width: 100%;
    height: 26px;
    margin-top: 28px;
    background: var(--text-3);
    mask: var(--ornament) center / 110px 26px no-repeat;
  }

  .admin-row {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 64px;
    padding: 12px 8px 12px 24px;
    border: none;
    border-bottom: 1px solid var(--border-soft);
    background: transparent;
    text-align: left;
    transition: background-color 0.2s ease;
  }

  .admin-row::before {
    content: "";
    position: absolute;
    left: 6px;
    top: 50%;
    width: 8px;
    height: 8px;
    border: 1px solid var(--text-2);
    background: var(--accent);
    transform: translateY(-50%) rotate(45deg);
  }

  .admin-row:hover {
    background: var(--primary-soft);
  }

  .admin-row-main {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    border: none;
    padding: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .admin-row-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .admin-row-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text);
    font-size: clamp(14px, 1.25vw, 18px);
    font-weight: 600;
    letter-spacing: -0.5px;
  }

  .admin-tag {
    flex-shrink: 0;
    padding: 2px 7px;
    border: 1px solid var(--border-strong);
    border-radius: 3px;
    background: var(--surface-2);
    color: var(--text);
    font-size: 11px;
    font-weight: 700;
  }

  .admin-tag.status-대기 {
    background: var(--surface-2);
    color: var(--text-2);
  }

  .admin-tag.status-채택 {
    background: var(--primary-soft);
    border-color: var(--text-2);
    color: var(--text);
  }

  .admin-tag.status-반려 {
    opacity: 0.72;
  }

  .admin-row-sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-2);
    font-size: 12px;
  }

  .admin-row-side {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .admin-row-date {
    color: var(--text-2);
    font-size: 13px;
    white-space: nowrap;
    margin-right: 4px;
  }

  .admin-mini-btn {
    padding: 4px 8px;
    border: 1px solid var(--border-strong);
    border-radius: 3px;
    background: var(--surface);
    color: var(--text);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .admin-mini-btn:hover {
    background: var(--primary-soft);
  }

  .admin-mini-btn.is-approve {
    background: var(--primary);
  }

  .admin-empty {
    margin: 28px 0 8px;
    text-align: center;
    color: var(--text-2);
    font-size: 14px;
  }

  .admin-denied {
    padding: 48px 20px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .admin-denied h3 {
    margin: 0;
    font-family: "Noto Serif KR", "Batang", serif;
    font-size: 22px;
  }

  .admin-denied p {
    margin: 0;
    color: var(--text-2);
    font-size: 14px;
  }

  .modal-stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: var(--text);
  }

  .modal-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .modal-field > label {
    font-size: 13px;
    font-weight: 600;
  }

  .modal-inline-check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
  }

  .modal-select,
  .modal-textarea {
    width: 100%;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font-family: inherit;
    font-size: 14px;
  }

  .modal-textarea {
    min-height: 120px;
    resize: vertical;
    line-height: 1.65;
  }

  .pdf-drop {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 16px 12px;
    border: 1px dashed var(--border-strong);
    border-radius: 8px;
    background: var(--surface-2);
    cursor: pointer;
    text-align: center;
  }

  .pdf-drop span {
    font-size: 13px;
  }

  .pdf-drop small {
    font-size: 11px;
    color: var(--text-2);
  }

  .pdf-chip,
  .detail-pdf-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-2);
  }

  .pdf-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .pdf-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 600;
  }

  .pdf-size {
    font-size: 11px;
    color: var(--text-2);
  }

  .detail-meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-soft);
    font-size: 12px;
    color: var(--text-2);
  }

  .detail-content {
    margin: 0;
    padding: 12px;
    border: 1px solid var(--border-soft);
    border-radius: 8px;
    background: var(--bg);
    white-space: pre-wrap;
    line-height: 1.7;
    font-size: 14px;
    max-height: 220px;
    overflow-y: auto;
  }

  .detail-pdf-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }

  .detail-link {
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text);
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
  }

  .modal-error {
    margin: 0;
    font-size: 12px;
    color: #d9534f;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 4px;
  }
`;

const AdminPage = () => {
  // 공통 Layout 이 내려주는 값(status, profile)으로 로그인·권한 판단 (Layout 은 수정하지 않음)
  const { status, profile } = useOutletContext() ?? {};
  const isLogIn = status === "ready";
  const authority = profile?.authority ?? null;
  const navigate = useNavigate();

  const isAdmin = Boolean(isLogIn && authority === "ROLE_ADMIN");
  const onGoHome = () => navigate("/");

  const [activeTab, setActiveTab] = useState("notices");
  const [keyword, setKeyword] = useState("");

  const [notices, setNotices] = useState(initialNotices);
  const [noticeCategory, setNoticeCategory] = useState("전체");
  const [isNoticeEditorOpen, setIsNoticeEditorOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [formCategory, setFormCategory] = useState("공지");
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formPinned, setFormPinned] = useState(true);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [viewingNotice, setViewingNotice] = useState(null);
  const [viewingProposal, setViewingProposal] = useState(null);
  const [reviewMemo, setReviewMemo] = useState("");

  const [proposals, setProposals] = useState([]);
  useEffect(() => {
    const fetchProposals = async () => {
      try {
        const res = await AxiosApi.scenarioAdminList();
        console.log("관리자 시나리오 목록:", res.data);
        setProposals(res.data);
      } catch (error) {
        console.error("시나리오 목록 조회 실패:", error);
      }
    };

    if (isAdmin) {
      fetchProposals();
    }
  }, [isAdmin]);
  const [proposalStatusFilter, setProposalStatusFilter] = useState("전체");
  const [proposalPdfUrl, setProposalPdfUrl] = useState("");
  const [proposalPdfLoading, setProposalPdfLoading] = useState(false);
  // 관리자 시나리오 직접 등록
  const [isDirectScenarioOpen, setIsDirectScenarioOpen] = useState(false);
  const [directTitle, setDirectTitle] = useState("");
  const [directContent, setDirectContent] = useState("");
  const [directPdfFile, setDirectPdfFile] = useState(null);
  const [directErrorMsg, setDirectErrorMsg] = useState("");
  const [isDirectSubmitting, setIsDirectSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const pendingProposalCount = useMemo(
    () => proposals.filter((p) => p.status === "PENDING").length,
    [proposals],
  );
  const visibleNotices = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return notices.filter((item) => {
      const matchCat =
        noticeCategory === "전체" || item.category === noticeCategory;
      const matchKw =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      return matchCat && matchKw;
    });
  }, [notices, noticeCategory, keyword]);

  const visibleProposals = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return proposals.filter((item) => {
      const matchStatus =
        proposalStatusFilter === "전체" ||
        statusToKorean(item.status) === proposalStatusFilter;
      const matchKw =
        !q ||
        item.title.toLowerCase().includes(q) ||
        String(item.nickname ?? "")
          .toLowerCase()
          .includes(q) ||
        item.content.toLowerCase().includes(q);
      return matchStatus && matchKw;
    });
  }, [proposals, proposalStatusFilter, keyword]);

  const clearDraftPdf = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfFile(null);
    setPdfUrl("");
  };
  const clearProposalPdf = () => {
    if (proposalPdfUrl) {
      URL.revokeObjectURL(proposalPdfUrl);
    }

    setProposalPdfUrl("");
  };

  const openCreateNotice = () => {
    clearDraftPdf();
    setEditingNotice(null);
    setFormCategory("공지");
    setFormTitle("");
    setFormContent("");
    setFormPinned(true);
    setErrorMsg("");
    setIsNoticeEditorOpen(true);
  };

  const openEditNotice = (notice) => {
    clearDraftPdf();
    setEditingNotice(notice);
    setFormCategory(notice.category);
    setFormTitle(notice.title.replace(/^\[[^\]]+\]\s*/, ""));
    setFormContent(notice.content);
    setFormPinned(Boolean(notice.pinned));
    setErrorMsg("");
    setIsNoticeEditorOpen(true);
  };

  const handleSelectPdf = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setErrorMsg("PDF 파일(.pdf)만 첨부할 수 있습니다.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setErrorMsg(`최대 ${MAX_PDF_MB}MB까지 첨부할 수 있습니다.`);
      event.target.value = "";
      return;
    }

    clearDraftPdf();
    setErrorMsg("");
    setPdfFile(file);
    setPdfUrl(URL.createObjectURL(file));
  };

  const handleSaveNotice = (event) => {
    event.preventDefault();
    const cleanTitle = formTitle.trim();
    const cleanContent = formContent.trim();

    if (!cleanTitle) {
      setErrorMsg("공지 제목을 입력해 주세요.");
      return;
    }
    if (!cleanContent) {
      setErrorMsg("공지 내용을 입력해 주세요.");
      return;
    }

    const formattedTitle = cleanTitle.startsWith("[")
      ? cleanTitle
      : `[${formCategory}] ${cleanTitle}`;

    if (editingNotice) {
      const nextPdf = pdfFile
        ? { name: pdfFile.name, size: pdfFile.size, url: pdfUrl }
        : editingNotice.pdf;

      if (pdfFile && editingNotice.pdf?.url) {
        URL.revokeObjectURL(editingNotice.pdf.url);
      }

      setNotices((prev) =>
        prev.map((item) =>
          item.id === editingNotice.id
            ? {
                ...item,
                category: formCategory,
                title: formattedTitle,
                content: cleanContent,
                pinned: formPinned,
                pdf: nextPdf,
              }
            : item,
        ),
      );
    } else {
      const newNotice = {
        id: Date.now(),
        category: formCategory,
        title: formattedTitle,
        content: cleanContent,
        pinned: formPinned,
        author: "관리자",
        date: getShortDate(),
        pdf: pdfFile
          ? { name: pdfFile.name, size: pdfFile.size, url: pdfUrl }
          : null,
      };
      setNotices((prev) => [newNotice, ...prev]);
    }

    setPdfFile(null);
    setPdfUrl("");
    setEditingNotice(null);
    setIsNoticeEditorOpen(false);
  };

  const handleDeleteNotice = (noticeId) => {
    setNotices((prev) => {
      const target = prev.find((item) => item.id === noticeId);
      if (target?.pdf?.url) URL.revokeObjectURL(target.pdf.url);
      return prev.filter((item) => item.id !== noticeId);
    });
    if (viewingNotice?.id === noticeId) setViewingNotice(null);
  };

  const openProposalDetail = async (proposal) => {
    clearProposalPdf();

    setViewingProposal(proposal);
    setReviewMemo(proposal.adminMemo ?? "");

    if (!proposal.hasPdf) return;

    try {
      setProposalPdfLoading(true);

      const res = await AxiosApi.scenarioPdf(proposal.id);
      const pdfUrl = URL.createObjectURL(res.data);

      setProposalPdfUrl(pdfUrl);
    } catch (error) {
      console.error("제안 PDF 조회 실패:", error);
      alert("PDF 파일을 불러오지 못했습니다.");
    } finally {
      setProposalPdfLoading(false);
    }
  };

  const handleUpdateProposalStatus = async (proposal, nextStatus, memoText) => {
    if (proposal.status !== "PENDING") {
      alert("이미 처리된 시나리오입니다.");
      return false;
    }

    try {
      const data = {
        status: nextStatus,
        adminMemo: memoText ?? proposal.adminMemo ?? "",
      };

      await AxiosApi.scenarioUpdateStatus(proposal.id, data);

      setProposals((prev) =>
        prev.map((item) =>
          item.id === proposal.id
            ? { ...item, status: nextStatus, adminMemo: data.adminMemo }
            : item,
        ),
      );

      setViewingProposal((prev) =>
        prev && prev.id === proposal.id
          ? { ...prev, status: nextStatus, adminMemo: data.adminMemo }
          : prev,
      );

      alert("시나리오 상태가 변경되었습니다.");
      return true;
    } catch (error) {
      console.error("시나리오 상태 변경 실패:", error);
      alert("시나리오 상태 변경에 실패했습니다.");
      return false;
    }
  };

  // 관리자 직접 등록 모달 열기
  const openDirectScenario = () => {
    setDirectTitle("");
    setDirectContent("");
    setDirectPdfFile(null);
    setDirectErrorMsg("");
    setIsDirectScenarioOpen(true);
  };

  // 관리자 직접 등록 모달 닫기
  const closeDirectScenario = () => {
    if (isDirectSubmitting) return;

    setIsDirectScenarioOpen(false);
    setDirectTitle("");
    setDirectContent("");
    setDirectPdfFile(null);
    setDirectErrorMsg("");
  };

  // 직접 등록 PDF 선택
  const handleSelectDirectPdf = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setDirectErrorMsg("PDF 파일(.pdf)만 첨부할 수 있습니다.");
      setDirectPdfFile(null);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setDirectErrorMsg(`최대 ${MAX_PDF_MB}MB까지 첨부할 수 있습니다.`);
      setDirectPdfFile(null);
      event.target.value = "";
      return;
    }

    setDirectErrorMsg("");
    setDirectPdfFile(file);
  };

  // 관리자 시나리오 직접 등록
  const handleDirectScenarioSubmit = async (event) => {
    event.preventDefault();

    const cleanTitle = directTitle.trim();
    const cleanContent = directContent.trim();

    if (!cleanTitle) {
      setDirectErrorMsg("시나리오 제목을 입력해 주세요.");
      return;
    }

    if (!cleanContent) {
      setDirectErrorMsg("시나리오 내용을 입력해 주세요.");
      return;
    }

    if (!directPdfFile) {
      setDirectErrorMsg("시나리오 PDF 파일을 첨부해 주세요.");
      return;
    }

    const formData = new FormData();

    formData.append(
      "dto",
      new Blob(
        [
          JSON.stringify({
            title: cleanTitle,
            content: cleanContent,
          }),
        ],
        { type: "application/json" },
      ),
    );

    formData.append("file", directPdfFile);

    try {
      setIsDirectSubmitting(true);
      setDirectErrorMsg("");

      await AxiosApi.scenarioAdminCreate(formData);

      // 등록 성공 후 관리자 시나리오 목록 다시 조회
      const res = await AxiosApi.scenarioAdminList();
      setProposals(res.data);

      setIsDirectScenarioOpen(false);
      setDirectTitle("");
      setDirectContent("");
      setDirectPdfFile(null);

      alert("시나리오가 등록되었습니다.");
    } catch (error) {
      console.error("관리자 시나리오 직접 등록 실패:", error);

      // 등록 자체는 성공했지만 목록 조회만 실패했을 가능성 구분
      if (error.config?.url?.includes("/scenarios/admin")) {
        setDirectErrorMsg(
          "시나리오 등록 또는 목록 갱신에 실패했습니다. 서버 응답을 확인해 주세요.",
        );
      } else {
        setDirectErrorMsg("시나리오 목록을 갱신하지 못했습니다.");
      }
    } finally {
      setIsDirectSubmitting(false);
    }
  };

  if (!isAdmin) {
    return (
      <PageShell>
        <AdminWrapper>
          <Panel as="section" className="admin-panel">
            <div className="admin-denied">
              <h3>관리자 전용 페이지입니다</h3>
              <p>
                관리자 계정(ID: 1 / ROLE_ADMIN)으로 로그인한 경우에만 접근할 수
                있습니다.
              </p>
              <Btn type="button" onClick={onGoHome}>
                홈으로 돌아가기
              </Btn>
            </div>
          </Panel>
        </AdminWrapper>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <AdminWrapper>
        <Panel as="section" className="admin-panel">
          <div className="admin-header">
            <div className="admin-title-group">
              <SectionTitle
                icon={
                  <BoardIcon
                    src={activeTab === "notices" ? megaphoneIcon : bookIcon}
                    size={26}
                  />
                }
                title="관리자 페이지"
              />
              <span className="admin-badge">ADMIN</span>
            </div>

            <div
              className="admin-main-tabs"
              role="tablist"
              aria-label="관리자 메뉴"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "notices"}
                className={`admin-main-tab ${
                  activeTab === "notices" ? "is-active" : ""
                }`}
                onClick={() => {
                  setActiveTab("notices");
                  setKeyword("");
                }}
              >
                공지 관리
                <span className="admin-count-pill">{notices.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "proposals"}
                className={`admin-main-tab ${
                  activeTab === "proposals" ? "is-active" : ""
                }`}
                onClick={() => {
                  setActiveTab("proposals");
                  setKeyword("");
                }}
              >
                시나리오 제안함
                <span className="admin-count-pill">{pendingProposalCount}</span>
              </button>
            </div>

            <div className="admin-divider">
              <Divider />
            </div>
          </div>

          <div className="admin-toolbar">
            {activeTab === "notices" ? (
              <div
                className="admin-sub-tabs"
                role="tablist"
                aria-label="공지 분류"
              >
                {NOTICE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={noticeCategory === cat}
                    className={`admin-chip ${
                      noticeCategory === cat ? "is-active" : ""
                    }`}
                    onClick={() => setNoticeCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            ) : (
              <div
                className="admin-sub-tabs"
                role="tablist"
                aria-label="제안 상태"
              >
                {PROPOSAL_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    role="tab"
                    aria-selected={proposalStatusFilter === st}
                    className={`admin-chip ${
                      proposalStatusFilter === st ? "is-active" : ""
                    }`}
                    onClick={() => setProposalStatusFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}

            <div className="admin-toolbar-right">
              <div className="admin-search" role="search">
                <BoardIcon src={searchIcon} size={18} />
                <Input
                  type="search"
                  aria-label="검색"
                  placeholder={
                    activeTab === "notices"
                      ? "공지 제목·내용 검색"
                      : "시나리오 제목·제안자 검색"
                  }
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              {activeTab === "notices" && (
                <button
                  type="button"
                  className="admin-write-btn"
                  onClick={openCreateNotice}
                >
                  + 공지 작성
                </button>
              )}
              {activeTab === "proposals" && (
                <button
                  type="button"
                  className="admin-write-btn"
                  onClick={openDirectScenario}
                >
                  + 시나리오 직접 등록
                </button>
              )}
            </div>
          </div>

          {activeTab === "notices" ? (
            <div className="admin-list">
              {visibleNotices.length === 0 ? (
                <p className="admin-empty">등록된 공지사항이 없습니다.</p>
              ) : (
                visibleNotices.map((notice) => (
                  <div key={notice.id} className="admin-row">
                    <button
                      type="button"
                      className="admin-row-main"
                      onClick={() => setViewingNotice(notice)}
                    >
                      <div className="admin-row-title-wrap">
                        {notice.pinned && (
                          <span className="admin-tag">커뮤니티 상단 노출</span>
                        )}
                        <span className="admin-row-title">{notice.title}</span>
                        {notice.pdf && <span className="admin-tag">PDF</span>}
                      </div>

                      <span className="admin-row-sub">
                        {notice.pdf
                          ? `첨부: ${notice.pdf.name} (${formatFileSize(notice.pdf.size)})`
                          : notice.content}
                      </span>
                    </button>

                    <div className="admin-row-side">
                      <span className="admin-row-date">{notice.date}</span>

                      <button
                        type="button"
                        className="admin-mini-btn"
                        onClick={() => openEditNotice(notice)}
                      >
                        수정
                      </button>

                      <button
                        type="button"
                        className="admin-mini-btn"
                        onClick={() => handleDeleteNotice(notice.id)}
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="admin-list">
              {visibleProposals.length === 0 ? (
                <p className="admin-empty">접수된 시나리오 제안이 없습니다.</p>
              ) : (
                visibleProposals.map((proposal) => (
                  <div key={proposal.id} className="admin-row">
                    <button
                      type="button"
                      className="admin-row-main"
                      onClick={() => openProposalDetail(proposal)}
                    >
                      <div className="admin-row-title-wrap">
                        <span
                          className={`admin-tag status-${statusToKorean(proposal.status)}`}
                        >
                          {statusToKorean(proposal.status)}
                        </span>

                        <span className="admin-row-title">
                          {proposal.title}
                        </span>

                        {proposal.hasPdf && (
                          <span className="admin-tag">PDF</span>
                        )}
                      </div>

                      <span className="admin-row-sub">
                        제안자: {proposal.nickname}
                      </span>
                    </button>

                    <div className="admin-row-side">
                      {proposal.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            className="admin-mini-btn is-approve"
                            onClick={async () => {
                              await handleUpdateProposalStatus(
                                proposal,
                                "APPROVED",
                              );
                            }}
                          >
                            채택
                          </button>

                          <button
                            type="button"
                            className="admin-mini-btn"
                            onClick={async () => {
                              await handleUpdateProposalStatus(
                                proposal,
                                "REJECTED",
                              );
                            }}
                          >
                            반려
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </Panel>
      </AdminWrapper>

      {/* 공지 작성 / 수정 모달 */}
      <Modal
        isOpen={isNoticeEditorOpen}
        onClose={() => {
          clearDraftPdf();
          setIsNoticeEditorOpen(false);
        }}
        title={editingNotice ? "공지사항 수정" : "공지사항 작성"}
      >
        <form className="modal-stack" onSubmit={handleSaveNotice}>
          <div className="modal-field">
            <label htmlFor="admin-notice-cat">분류</label>
            <select
              id="admin-notice-cat"
              className="modal-select"
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value)}
            >
              {NOTICE_CATEGORIES.filter((c) => c !== "전체").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-field">
            <label htmlFor="admin-notice-title">제목</label>
            <Input
              id="admin-notice-title"
              type="text"
              placeholder="공지 제목을 입력하세요"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
            />
          </div>

          <div className="modal-field">
            <label htmlFor="admin-notice-content">내용</label>
            <textarea
              id="admin-notice-content"
              className="modal-textarea"
              placeholder="공지 내용을 입력하세요"
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
            />
          </div>

          <label className="modal-inline-check">
            <input
              type="checkbox"
              checked={formPinned}
              onChange={(e) => setFormPinned(e.target.checked)}
            />
            커뮤니티 게시판 상단에 고정 노출
          </label>

          <div className="modal-field">
            <label htmlFor="admin-notice-pdf">PDF 첨부</label>
            {!pdfFile ? (
              <label htmlFor="admin-notice-pdf" className="pdf-drop">
                <span>PDF 파일 선택</span>
                <small>
                  .pdf 전용 · 최대 {MAX_PDF_MB}MB
                  {editingNotice?.pdf
                    ? ` (기존 파일: ${editingNotice.pdf.name})`
                    : ""}
                </small>
                <input
                  id="admin-notice-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleSelectPdf}
                  hidden
                />
              </label>
            ) : (
              <div className="pdf-chip">
                <div className="pdf-meta">
                  <span className="pdf-name">{pdfFile.name}</span>
                  <span className="pdf-size">
                    {formatFileSize(pdfFile.size)}
                  </span>
                </div>
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={clearDraftPdf}
                >
                  제거
                </button>
              </div>
            )}
          </div>

          {errorMsg && <p className="modal-error">{errorMsg}</p>}

          <div className="modal-footer">
            <Btn
              type="button"
              onClick={() => {
                clearDraftPdf();
                setIsNoticeEditorOpen(false);
              }}
            >
              취소
            </Btn>
            <Btn type="submit">{editingNotice ? "수정 완료" : "공지 등록"}</Btn>
          </div>
        </form>
      </Modal>

      {/* 공지 상세 모달 */}
      <Modal
        isOpen={Boolean(viewingNotice)}
        onClose={() => setViewingNotice(null)}
        title={viewingNotice?.title ?? "공지 상세"}
      >
        {viewingNotice && (
          <div className="modal-stack">
            <div className="detail-meta">
              <span>
                {viewingNotice.category} · {viewingNotice.author}
              </span>
              <span>{viewingNotice.date}</span>
            </div>

            <p className="detail-content">{viewingNotice.content}</p>

            {viewingNotice.pdf && (
              <div className="detail-pdf-box">
                <div className="pdf-meta">
                  <span className="pdf-name">{viewingNotice.pdf.name}</span>
                  <span className="pdf-size">
                    PDF · {formatFileSize(viewingNotice.pdf.size)}
                  </span>
                </div>
                {viewingNotice.pdf.url && (
                  <div className="detail-pdf-actions">
                    <a
                      href={viewingNotice.pdf.url}
                      target="_blank"
                      rel="noreferrer"
                      className="detail-link"
                    >
                      열기
                    </a>
                    <a
                      href={viewingNotice.pdf.url}
                      download={viewingNotice.pdf.name}
                      className="detail-link"
                    >
                      다운로드
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="modal-footer">
              <Btn type="button" onClick={() => setViewingNotice(null)}>
                닫기
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* 시나리오 제안 상세 검토 & 채택/반려 모달 */}
      <Modal
        isOpen={Boolean(viewingProposal)}
        onClose={() => {
          clearProposalPdf();
          setViewingProposal(null);
        }}
        title={viewingProposal?.title ?? "시나리오 제안 검토"}
      >
        {viewingProposal && (
          <div className="modal-stack">
            <div className="detail-meta">
              <span>
                제안자: {viewingProposal.nickname} · 상태:{" "}
                <strong>{statusToKorean(viewingProposal.status)}</strong>
              </span>
            </div>

            <p className="detail-content">{viewingProposal.content}</p>

            {viewingProposal.hasPdf && (
              <div className="detail-pdf-box">
                <div className="pdf-meta">
                  <span className="pdf-name">
                    {viewingProposal.pdfOriginalName}
                  </span>
                  <span className="pdf-size">첨부 시나리오 PDF</span>
                </div>

                {proposalPdfLoading ? (
                  <span>PDF 불러오는 중...</span>
                ) : proposalPdfUrl ? (
                  <div className="detail-pdf-actions">
                    <a
                      href={proposalPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="detail-link"
                    >
                      PDF 열기
                    </a>

                    <a
                      href={proposalPdfUrl}
                      download={viewingProposal.pdfOriginalName}
                      className="detail-link"
                    >
                      다운로드
                    </a>
                  </div>
                ) : null}
              </div>
            )}

            <div className="modal-field">
              <label htmlFor="admin-proposal-memo">검토 메모 / 사유</label>
              <Input
                id="admin-proposal-memo"
                type="text"
                placeholder="채택 메모 또는 반려 사유를 입력하세요"
                value={reviewMemo}
                onChange={(e) => setReviewMemo(e.target.value)}
              />
            </div>

            <div className="modal-footer">
              <Btn
                type="button"
                onClick={async () => {
                  const success = await handleUpdateProposalStatus(
                    viewingProposal,
                    "REJECTED",
                    reviewMemo.trim(),
                  );

                  if (success) {
                    clearProposalPdf();
                    setViewingProposal(null);
                  }
                }}
              >
                반려 처리
              </Btn>

              <Btn
                type="button"
                onClick={async () => {
                  const success = await handleUpdateProposalStatus(
                    viewingProposal,
                    "APPROVED",
                    reviewMemo.trim(),
                  );

                  if (success) {
                    clearProposalPdf();
                    setViewingProposal(null);
                  }
                }}
              >
                시나리오 채택
              </Btn>
            </div>
          </div>
        )}
      </Modal>
      {/* 관리자 시나리오 직접 등록 모달 */}
      <Modal
        isOpen={isDirectScenarioOpen}
        onClose={closeDirectScenario}
        title="시나리오 직접 등록"
      >
        <form className="modal-stack" onSubmit={handleDirectScenarioSubmit}>
          <div className="modal-field">
            <label htmlFor="admin-direct-title">시나리오 제목</label>
            <Input
              id="admin-direct-title"
              type="text"
              placeholder="시나리오 제목을 입력하세요"
              value={directTitle}
              onChange={(e) => setDirectTitle(e.target.value)}
            />
          </div>

          <div className="modal-field">
            <label htmlFor="admin-direct-content">시나리오 내용</label>
            <textarea
              id="admin-direct-content"
              className="modal-textarea"
              placeholder="시나리오 내용을 입력하세요"
              value={directContent}
              onChange={(e) => setDirectContent(e.target.value)}
            />
          </div>

          <div className="modal-field">
            <label htmlFor="admin-direct-pdf">시나리오 PDF 첨부</label>

            {!directPdfFile ? (
              <label htmlFor="admin-direct-pdf" className="pdf-drop">
                <span>PDF 파일 선택</span>
                <small>.pdf 전용 · 최대 {MAX_PDF_MB}MB</small>

                <input
                  id="admin-direct-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleSelectDirectPdf}
                  hidden
                />
              </label>
            ) : (
              <div className="pdf-chip">
                <div className="pdf-meta">
                  <span className="pdf-name">{directPdfFile.name}</span>
                  <span className="pdf-size">
                    {formatFileSize(directPdfFile.size)}
                  </span>
                </div>

                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => setDirectPdfFile(null)}
                >
                  제거
                </button>
              </div>
            )}
          </div>

          {directErrorMsg && <p className="modal-error">{directErrorMsg}</p>}

          <div className="modal-footer">
            <Btn
              type="button"
              onClick={closeDirectScenario}
              disabled={isDirectSubmitting}
            >
              취소
            </Btn>

            <Btn type="submit" disabled={isDirectSubmitting}>
              {isDirectSubmitting ? "등록 중..." : "시나리오 등록"}
            </Btn>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
};

export default AdminPage;
