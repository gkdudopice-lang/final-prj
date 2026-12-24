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
const NOTICE_CATEGORIES = ["전체", "안내", "업데이트"];
const PROPOSAL_STATUSES = ["전체", "대기", "채택", "반려"];

const NOTICE_CATEGORY_MAP = {
  안내: "GENERAL",
  업데이트: "UPDATE",
};

const formatFileSize = (bytes = 0) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

const ProposalModalStyles = styled.div`
  .modal-stack {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 20px;
    width: 100%;
    margin-top: 12px;
  }

  .modal-footer > button {
    min-width: 110px;
    flex: 0 0 auto;
  }

  .modal-textarea {
    width: 100%;
    height: 240px;
    min-height: 240px;
    max-height: 240px;
    resize: none;
    box-sizing: border-box;
    padding: 12px;
    line-height: 1.65;
    overflow-y: auto;
  }

  .pdf-drop-zone {
    box-sizing: border-box;
    display: flex;
    flex: 0 0 300px;
    width: 100%;
    height: 300px;
    min-height: 300px;

    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;

    padding: 24px;
    border: 2px dashed var(--border-strong);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .pdf-drop-zone:hover,
  .pdf-drop-zone.dragging {
    border-color: var(--accent);
    background: var(--primary-soft);
  }

  .pdf-drop-zone .pdf-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    color: var(--text);
    font-size: 13px;
    font-weight: 700;
  }

  .pdf-drop-zone strong {
    color: var(--text);
    font-size: 16px;
    line-height: 1.5;
  }

  .pdf-drop-zone span {
    font-size: 13px;
    line-height: 1.6;
  }

  .pdf-drop-zone .pdf-limit {
    padding: 5px 12px;
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
  }

  .direct-pdf-drop {
    box-sizing: border-box;
    display: flex;
    width: 100%;
    height: 300px;
    min-height: 300px;
    flex: 0 0 300px;

    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;

    padding: 24px;
    border: 2px dashed var(--border-strong);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .direct-pdf-drop:hover,
  .direct-pdf-drop.dragging {
    border-color: var(--accent);
    background: var(--primary-soft);
  }

  .direct-pdf-drop .pdf-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    color: var(--text);
    font-size: 13px;
    font-weight: 700;
  }

  .direct-pdf-drop strong {
    color: var(--text);
    font-size: 16px;
    line-height: 1.5;
  }

  .direct-pdf-drop span {
    font-size: 13px;
    line-height: 1.6;
  }

  .direct-pdf-drop .pdf-limit {
    padding: 5px 12px;
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
  }
  .modal-select {
    width: 20%;

    padding: 0 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background-color: var(--surface);
    color: var(--text);
    font-family: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  .modal-select,
  .modal-field input[type="text"] {
    height: 46px;
  }

  .modal-select:focus {
    outline: 2px solid var(--primary);
    outline-offset: 1px;
  }

  .modal-select option {
    background-color: var(--surface);
    color: var(--text);
  }

  .modal-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .modal-field > label {
    font-size: 16px;
    font-weight: 550;
  }
`;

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

  .modal-inline-check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
  }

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

  .pdf-drop {
    box-sizing: border-box;
    display: flex;
    flex: 0 0 300px;
    width: 100%;
    height: 300px;
    min-height: 300px;

    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;

    padding: 24px;
    border: 2px dashed var(--border-strong);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .pdf-drop:hover,
  .pdf-drop.dragging {
    border-color: var(--accent);
    background: var(--primary-soft);
  }

  .pdf-drop .pdf-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    color: var(--text);
    font-size: 13px;
    font-weight: 700;
  }

  .pdf-drop strong {
    color: var(--text);
    font-size: 16px;
    line-height: 1.5;
  }

  .pdf-drop span {
    font-size: 13px;
    line-height: 1.6;
  }

  .pdf-drop .pdf-limit {
    padding: 5px 12px;
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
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

  .direct-pdf-drop {
    box-sizing: border-box;
    display: flex;
    flex: 0 0 300px;
    width: 100%;
    height: 300px;
    min-height: 300px;

    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;

    padding: 24px;
    border: 2px dashed var(--border-strong);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .direct-pdf-drop:hover,
  .direct-pdf-drop.dragging {
    border-color: var(--accent);
    background: var(--primary-soft);
  }

  .direct-pdf-drop .pdf-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    color: var(--text);
    font-size: 13px;
    font-weight: 700;
  }

  .direct-pdf-drop strong {
    color: var(--text);
    font-size: 16px;
    line-height: 1.5;
  }

  .direct-pdf-drop span {
    font-size: 13px;
    line-height: 1.6;
  }

  .direct-pdf-drop .pdf-limit {
    padding: 5px 12px;
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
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

  const [notices, setNotices] = useState([]);
  const [noticeCategory, setNoticeCategory] = useState("전체");
  const [isNoticeEditorOpen, setIsNoticeEditorOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [formCategory, setFormCategory] = useState("안내");
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formPinned, setFormPinned] = useState(true);
  const [, setPdfFile] = useState(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [viewingNotice, setViewingNotice] = useState(null);
  const [viewingProposal, setViewingProposal] = useState(null);
  const [proposals, setProposals] = useState([]);

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        const res = await AxiosApi.noticeList();
        setNotices(res.data);
      } catch (error) {
        console.error("공지사항 목록 조회 실패:", error);
      }
    };

    if (isAdmin) {
      fetchNotices();
    }
  }, [isAdmin]);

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
  const [directPdfFile, setDirectPdfFile] = useState(null);
  const [directErrorMsg, setDirectErrorMsg] = useState("");
  const [isDirectSubmitting, setIsDirectSubmitting] = useState(false);
  const [isDraggingDirectPdf, setIsDraggingDirectPdf] = useState(false);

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

    return notices
      .filter((item) => {
        const matchCat =
          noticeCategory === "전체" ||
          item.category === NOTICE_CATEGORY_MAP[noticeCategory];

        const matchKw =
          !q ||
          String(item.title ?? "")
            .toLowerCase()
            .includes(q) ||
          String(item.content ?? "")
            .toLowerCase()
            .includes(q);

        return matchCat && matchKw;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notices, noticeCategory, keyword]);

  const visibleProposals = useMemo(() => {
    const q = keyword.trim().toLowerCase();

    return proposals.filter((item) => {
      const matchStatus =
        proposalStatusFilter === "전체" ||
        statusToKorean(item.status) === proposalStatusFilter;

      const matchKw =
        !q ||
        String(item.title ?? "")
          .toLowerCase()
          .includes(q) ||
        String(item.nickname ?? "")
          .toLowerCase()
          .includes(q) ||
        String(item.content ?? "")
          .toLowerCase()
          .includes(q);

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
    setEditingNotice(null);
    setFormCategory("안내");
    setFormTitle("");
    setFormContent("");
    setFormPinned(true);
    setErrorMsg("");
    setIsNoticeEditorOpen(true);
  };

  const openEditNotice = (notice) => {
    setEditingNotice(notice);
    setFormCategory(notice.category === "GENERAL" ? "안내" : "업데이트");
    setFormTitle(notice.title);
    setFormContent(notice.content);
    setFormPinned(Boolean(notice.pinned));
    setErrorMsg("");
    setIsNoticeEditorOpen(true);
  };

  // 관리자 직접 등록 PDF 드래그 앤 드롭
  const handleDirectPdfDrop = (event) => {
    event.preventDefault();
    setIsDraggingDirectPdf(false);

    handleSelectDirectPdf(event);
  };

  const handleSaveNotice = async (event) => {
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

    const data = {
      title: cleanTitle,
      content: cleanContent,
      category: NOTICE_CATEGORY_MAP[formCategory],
      pinned: formPinned,
    };

    try {
      if (editingNotice) {
        await AxiosApi.noticeUpdate(editingNotice.id, data);
      } else {
        await AxiosApi.noticeCreate(data);
      }

      const res = await AxiosApi.noticeList();
      setNotices(res.data);

      setPdfFile(null);
      setPdfUrl("");
      setEditingNotice(null);
      setIsNoticeEditorOpen(false);
      setErrorMsg("");
    } catch (error) {
      console.error("공지사항 저장 실패:", error);
      setErrorMsg("공지사항 저장에 실패했습니다.");
    }
  };

  const handleDeleteNotice = async (noticeId) => {
    try {
      await AxiosApi.noticeDelete(noticeId);

      const res = await AxiosApi.noticeList();
      setNotices(res.data);

      if (viewingNotice?.id === noticeId) {
        setViewingNotice(null);
      }
    } catch (error) {
      console.error("공지사항 삭제 실패:", error);
      setErrorMsg("공지사항 삭제에 실패했습니다.");
    }
  };

  const openProposalDetail = async (proposal) => {
    clearProposalPdf();

    setViewingProposal(proposal);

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

  const handleUpdateProposalStatus = async (proposal, nextStatus) => {
    if (proposal.status !== "PENDING") {
      alert("이미 처리된 시나리오입니다.");
      return false;
    }

    try {
      const data = {
        status: nextStatus,
      };

      await AxiosApi.scenarioUpdateStatus(proposal.id, data);

      setProposals((prev) =>
        prev.map((item) =>
          item.id === proposal.id ? { ...item, status: nextStatus } : item,
        ),
      );

      setViewingProposal((prev) =>
        prev && prev.id === proposal.id
          ? { ...prev, status: nextStatus }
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
    setDirectPdfFile(null);
    setDirectErrorMsg("");
    setIsDraggingDirectPdf(false);
    setIsDirectScenarioOpen(true);
  };

  // 관리자 직접 등록 모달 닫기
  const closeDirectScenario = () => {
    if (isDirectSubmitting) return;

    setIsDirectScenarioOpen(false);
    setDirectTitle("");
    setDirectPdfFile(null);
    setDirectErrorMsg("");
    setIsDraggingDirectPdf(false);
  };

  // 직접 등록 PDF 선택
  const handleSelectDirectPdf = (event) => {
    // 파일 선택과 드래그 앤 드롭 모두 지원
    const file = event.target.files?.[0] || event.dataTransfer?.files?.[0];

    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setDirectErrorMsg("PDF 파일(.pdf)만 첨부할 수 있습니다.");
      setDirectPdfFile(null);

      if (event.target.type === "file") {
        event.target.value = "";
      }
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setDirectErrorMsg(`최대 ${MAX_PDF_MB}MB까지 첨부할 수 있습니다.`);
      setDirectPdfFile(null);

      if (event.target.type === "file") {
        event.target.value = "";
      }
      return;
    }

    setDirectErrorMsg("");
    setDirectPdfFile(file);
  };

  // 관리자 시나리오 직접 등록
  const handleDirectScenarioSubmit = async (event) => {
    event.preventDefault();

    const cleanTitle = directTitle.trim();

    if (!cleanTitle) {
      setDirectErrorMsg("시나리오 제목을 입력해 주세요.");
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

      // 등록 성공 후 회원 제안 목록 다시 조회
      const res = await AxiosApi.scenarioAdminList();
      setProposals(res.data);

      setIsDirectScenarioOpen(false);
      setDirectTitle("");
      setDirectPdfFile(null);

      alert("시나리오가 등록되었습니다.");
    } catch (error) {
      console.error("관리자 시나리오 직접 등록 실패:", error);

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
                          <span className="admin-tag">상단 고정</span>
                        )}

                        <span className="admin-tag">
                          {notice.category === "GENERAL" ? "안내" : "업데이트"}
                        </span>

                        <span className="admin-row-title">{notice.title}</span>
                      </div>

                      <span className="admin-row-sub">{notice.content}</span>

                      <span className="admin-row-sub">
                        {notice.pdf
                          ? `첨부: ${notice.pdf.name} (${formatFileSize(notice.pdf.size)})`
                          : notice.content}
                      </span>
                    </button>

                    <div className="admin-row-side">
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
        maxWidth="600px"
        maxHeight="100vh"
      >
        <ProposalModalStyles>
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
              <ProposalModalStyles>
                <Input
                  id="admin-notice-content"
                  type="text"
                  placeholder="공지 내용을 입력하세요"
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                />
              </ProposalModalStyles>
            </div>

            <label className="modal-inline-check">
              <input
                type="checkbox"
                checked={formPinned}
                onChange={(e) => setFormPinned(e.target.checked)}
              />
              커뮤니티 게시판 상단에 고정 노출
            </label>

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
              <Btn type="submit">
                {editingNotice ? "수정 완료" : "공지 등록"}
              </Btn>
            </div>
          </form>
        </ProposalModalStyles>
      </Modal>

      {/* 공지 상세 모달 */}
      <Modal
        isOpen={Boolean(viewingNotice)}
        onClose={() => setViewingNotice(null)}
        title={viewingNotice?.title ?? "공지 상세"}
        maxWidth="600px"
        maxHeight="100vh"
      >
        {viewingNotice && (
          <ProposalModalStyles>
            <div className="modal-stack">
              <div className="detail-meta">
                <span>
                  {viewingNotice.category === "GENERAL" ? "안내" : "업데이트"}
                </span>

                <span>{viewingNotice.pinned ? "상단 고정" : "일반 공지"}</span>
              </div>
              {viewingNotice.content?.trim() && (
                <p className="detail-content">{viewingNotice.content}</p>
              )}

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
          </ProposalModalStyles>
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
        maxWidth="600px"
        maxHeight="100vh"
      >
        {viewingProposal && (
          <ProposalModalStyles>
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

              <div className="modal-footer">
                {viewingProposal.status === "PENDING" ? (
                  <>
                    <Btn
                      type="button"
                      onClick={async () => {
                        const success = await handleUpdateProposalStatus(
                          viewingProposal,
                          "REJECTED",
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
                        );

                        if (success) {
                          clearProposalPdf();
                          setViewingProposal(null);
                        }
                      }}
                    >
                      시나리오 채택
                    </Btn>
                  </>
                ) : (
                  <span>
                    이미 {statusToKorean(viewingProposal.status)} 처리된
                    시나리오입니다.
                  </span>
                )}

                <Btn
                  type="button"
                  onClick={() => {
                    clearProposalPdf();
                    setViewingProposal(null);
                  }}
                >
                  닫기
                </Btn>
              </div>
            </div>
          </ProposalModalStyles>
        )}
      </Modal>
      {/* 관리자 시나리오 직접 등록 모달 */}
      <Modal
        isOpen={isDirectScenarioOpen}
        onClose={closeDirectScenario}
        title="시나리오 직접 등록"
        maxWidth="600px"
        maxHeight="100vh"
      >
        <ProposalModalStyles>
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

            {/* PDF 첨부 영역 */}
            <div className="modal-field">
              <label htmlFor="admin-direct-pdf">시나리오 PDF 첨부</label>

              {!directPdfFile ? (
                <label
                  htmlFor="admin-direct-pdf"
                  className={`direct-pdf-drop ${
                    isDraggingDirectPdf ? "dragging" : ""
                  }`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDraggingDirectPdf(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setIsDraggingDirectPdf(false);
                  }}
                  onDrop={handleDirectPdfDrop}
                >
                  <span className="pdf-icon">PDF</span>
                  <strong>PDF 파일을 여기에 놓으세요</strong>
                  <span>파일을 드래그하거나 클릭하여 선택할 수 있습니다.</span>
                  <span className="pdf-limit">
                    PDF 형식 · 최대 {MAX_PDF_MB}MB
                  </span>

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
                    <span className="pdf-icon">PDF</span>
                    <div>
                      <strong className="pdf-name">{directPdfFile.name}</strong>
                      <small className="pdf-size">
                        {(directPdfFile.size / 1024 / 1024).toFixed(2)} MB
                      </small>
                    </div>
                  </div>

                  <button
                    type="button"
                    style={{ marginTop: "10px" }}
                    className="admin-mini-btn"
                    onClick={() => {
                      setDirectPdfFile(null);
                      setDirectErrorMsg("");
                    }}
                  >
                    파일 삭제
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
        </ProposalModalStyles>
      </Modal>
    </PageShell>
  );
};

export default AdminPage;
