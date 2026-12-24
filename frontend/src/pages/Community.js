import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import styled from "styled-components";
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

const IconBadge = styled.span`
  display: inline-block;
  width: ${({ $size = 20 }) => `${$size}px`};
  height: ${({ $size = 20 }) => `${$size}px`};
  flex-shrink: 0;
  background-color: currentColor;
  mask-image: ${({ $src }) => ($src ? `url("${$src}")` : "none")};
  mask-size: contain;
  mask-position: center;
  mask-repeat: no-repeat;
`;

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
    height: 130px;
    min-height: 130px;
    max-height: 130px;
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

  .my-proposal-row {
    display: grid;
    grid-template-columns: 30% 45% 25%;
    align-items: center;
  }

  .my-proposal-status-area {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  /* 커뮤니티 글 작성 내용 입력칸 */
  #comm-post-content {
    display: block;
    width: 100%;
    height: 120px;
    min-height: 120px;
    max-height: 120px;
    box-sizing: border-box;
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

  .pdf-attached {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
`;

const CommunityWrapper = styled.div`
  width: 100%;
  max-width: 1040px;
  min-height: 100%;
  margin: 0 auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  color: var(--text);
  font-family: "Noto Sans KR", "Malgun Gothic", sans-serif;

  .comm-panel {
    display: flex;
    flex-direction: column;
    padding: 28px 24px 36px;
    gap: 20px;
  }

  .comm-header {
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

  .comm-header h2 {
    margin: 0;
    color: var(--text);
    font-family: "Noto Serif KR", "Batang", serif;
    font-size: clamp(24px, 2.2vw, 32px);
    font-weight: 700;
    letter-spacing: -0.8px;
    text-shadow: 0 2px 3px var(--shadow);
  }

  .comm-divider {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 160px;
    height: 32px;
    transform: translate(-50%, 50%);
    pointer-events: none;
  }

  .comm-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .comm-primary-btn {
    padding: 8px 14px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--primary);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .comm-secondary-btn {
    padding: 8px 14px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .comm-notice-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 16px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--surface-2);
  }

  .comm-notice-heading {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 700;
    color: var(--text-2);
  }

  .comm-notice-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-top: 1px solid var(--border-soft);
    background: transparent;
    color: var(--text);
    text-align: left;
    cursor: pointer;
  }

  .comm-notice-item:hover {
    background: var(--primary-soft);
  }

  .comm-notice-title {
    font-size: 14px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .comm-notice-date {
    font-size: 12px;
    color: var(--text-2);
    flex-shrink: 0;
  }

  .comm-toolbar {
    display: flex;
    justify-content: flex-end;
  }

  .comm-search {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    max-width: 280px;
    padding: 4px 10px;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--surface);
    box-shadow: inset 0 0 0 2px var(--bg);
  }

  .comm-search input {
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

  .comm-list {
    display: flex;
    flex-direction: column;
  }

  .comm-list::after {
    content: "";
    display: block;
    width: 100%;
    height: 26px;
    margin-top: 28px;
    background: var(--text-3);
    mask: var(--ornament) center / 110px 26px no-repeat;
  }

  .comm-row {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 62px;
    padding: 12px 8px 12px 24px;
    border: none;
    border-bottom: 1px solid var(--border-soft);
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .comm-row::before {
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

  .comm-row:hover {
    background: var(--primary-soft);
  }

  .comm-row-title {
    font-size: clamp(14px, 1.2vw, 17px);
    font-weight: 600;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .comm-row-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    color: var(--text-2);
    flex-shrink: 0;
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
    font-weight: 600px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 16px;
    margin-top: 12px;
  }

  .modal-textarea {
    width: 100%;
    min-height: 120px;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font-family: inherit;
    font-size: 14px;
    resize: vertical;
    line-height: 1.65;
  }

  .modal-content-box {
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

  .modal-error {
    margin: 0;
    font-size: 12px;
    color: #d9534f;
  }

  /* 내 시나리오 제안 목록 */
  .my-proposal-list {
    display: flex;
    flex-direction: column;
    gap: 0;
    width: 100%;
    border: 1px solid var(--border-soft);
    border-radius: 8px;
    overflow: hidden;
    background: var(--surface-2);
  }

  /* 목록 헤더와 각 행 */
  .my-proposal-row {
    display: grid;
    grid-template-columns: 30% 45% 25%;
    align-items: center;
    width: 100%;
    min-height: 64px;
    box-sizing: border-box;
    padding: 12px 20px;
    border-bottom: 1px solid var(--border-soft);
  }

  /* 마지막 행 구분선 제거 */
  .my-proposal-row:last-child {
    border-bottom: none;
  }

  /* 헤더 */
  .my-proposal-header {
    min-height: 46px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
    font-weight: 700;
  }

  /* 제목 */
  .my-proposal-title {
    padding-right: 16px;
    color: var(--text);
    font-size: 14px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  /* PDF 파일 */
  .my-proposal-file {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    padding-right: 16px;
    color: var(--text-2);
    font-size: 13px;
  }

  .my-proposal-file-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 상태 영역 */
  .my-proposal-status-area {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  /* 상태 배지 */
  .my-proposal-status {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-width: 58px;
    padding: 6px 12px;
    border: 1px solid var(--border-strong);
    border-radius: 20px;
    background: var(--surface);
    font-size: 12px;
    font-weight: 700;
  }

  .my-proposal-status.pending {
    color: #d6ad63;
    border-color: #9b7943;
  }

  .my-proposal-status.approved {
    color: #8fbd91;
    border-color: #648b66;
  }

  .my-proposal-status.rejected {
    color: #d78b82;
    border-color: #a9655d;
  }

  /* 행 마우스 오버 */
  .my-proposal-data:hover {
    background: var(--primary-soft);
  }
`;

const Community = () => {
  // 공통 Layout 이 내려주는 값(status, profile)으로 로그인 상태 판단 (Layout 은 수정하지 않음)
  const { status, profile } = useOutletContext() ?? {};
  const navigate = useNavigate();

  const isLogIn = status === "ready";
  const currentMemberId = profile?.id ?? profile?.memberId ?? null;

  const isMyPost = (post) =>
    currentMemberId != null &&
    post?.memberId != null &&
    String(currentMemberId) === String(post.memberId);

  const [posts, setPosts] = useState([]);
  const [notices, setNotices] = useState([]);
  const [propContent, setPropContent] = useState("");
  const [myProposals, setMyProposals] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [viewingPost, setViewingPost] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [viewingNotice, setViewingNotice] = useState(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postError, setPostError] = useState("");
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [propTitle, setPropTitle] = useState("");
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const [propPdfFile, setPropPdfFile] = useState(null);
  const [propError, setPropError] = useState("");
  const [isMyProposalOpen, setIsMyProposalOpen] = useState(false);

  // 백엔드 게시글 목록 조회
  const fetchPosts = async () => {
    try {
      const res = await AxiosApi.communityList();

      const mappedPosts = res.data.map((post) => ({
        id: post.id,
        title: post.title,
        content: post.content,
        author: post.nickname,
        memberId: post.memberId,
        date: "",
      }));

      setPosts(mappedPosts);
    } catch (error) {
      console.error("게시글 목록 조회 실패:", error);
      alert("게시글 목록을 불러오지 못했습니다.");
    }
  };

  const fetchNotices = async () => {
    try {
      const res = await AxiosApi.noticeList();

      const mappedNotices = res.data
        .filter((notice) => notice.pinned)
        .map((notice) => ({
          ...notice,
          type: "NOTICE",
          author: "관리자",
        }));

      setNotices(mappedNotices);
    } catch (error) {
      console.error("공지사항 목록 조회 실패:", error);
      alert("공지사항을 불러오지 못했습니다.");
    }
  };

  const combinedItems = useMemo(() => {
    return [
      ...notices,
      ...posts.map((post) => ({
        ...post,
        type: "COMMUNITY",
      })),
    ];
  }, [notices, posts]);

  useEffect(() => {
    fetchPosts();
    fetchNotices();
  }, []);

  useEffect(() => {
    return () => {
      if (propPdfFile?._previewUrl) {
        URL.revokeObjectURL(propPdfFile._previewUrl);
      }
    };
  }, [propPdfFile]);

  const visibleItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return combinedItems;
    return combinedItems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q),
    );
  }, [combinedItems, keyword]);

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!isLogIn) {
      setPostError("로그인한 사용자만 글을 작성할 수 있습니다.");
      return;
    }

    if (!postTitle.trim() || !postContent.trim()) {
      setPostError("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    try {
      const data = {
        title: postTitle.trim(),
        content: postContent.trim(),
      };

      if (editingPost) {
        // 기존 게시글 수정
        await AxiosApi.communityUpdate(editingPost.id, data);
        alert("게시글이 수정되었습니다.");
      } else {
        // 신규 게시글 작성
        await AxiosApi.communityCreate(data);
        alert("게시글이 등록되었습니다.");
      }

      await fetchPosts();

      setPostTitle("");
      setPostContent("");
      setPostError("");
      setEditingPost(null);
      setIsPostModalOpen(false);
    } catch (error) {
      console.error("게시글 저장 실패:", error);
      setPostError(
        error.response?.data?.message ||
          (editingPost
            ? "게시글 수정에 실패했습니다."
            : "게시글 등록에 실패했습니다."),
      );
    }
  };

  // 게시글 수정 시작
  const handleEditPost = (post) => {
    if (!isMyPost(post)) {
      alert("본인이 작성한 게시글만 수정할 수 있습니다.");
      return;
    }

    setEditingPost(post);
    setPostTitle(post.title);
    setPostContent(post.content);
    setPostError("");

    setViewingPost(null);
    setIsPostModalOpen(true);
  };

  // 게시글 삭제
  const handleDeletePost = async (post) => {
    if (!isMyPost(post)) {
      alert("본인이 작성한 게시글만 삭제할 수 있습니다.");
      return;
    }

    if (!window.confirm("정말 이 게시글을 삭제하시겠습니까?")) {
      return;
    }

    try {
      await AxiosApi.communityDelete(post.id);

      await fetchPosts();
      setViewingPost(null);

      alert("게시글이 삭제되었습니다.");
    } catch (error) {
      console.error("게시글 삭제 실패:", error);
      alert(error.response?.data?.message || "게시글 삭제에 실패했습니다.");
    }
  };

  // PDF 파일 검증 및 등록
  const validateProposalPdf = (file) => {
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setPropError("PDF 파일(.pdf)만 첨부할 수 있습니다.");
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setPropError(`최대 ${MAX_PDF_MB}MB까지 첨부할 수 있습니다.`);
      return;
    }

    if (propPdfFile?._previewUrl) {
      URL.revokeObjectURL(propPdfFile._previewUrl);
    }

    file._previewUrl = URL.createObjectURL(file);

    setPropPdfFile(file);
    setPropError("");
  };

  // 파일 선택
  const handlePdfChange = (e) => {
    const file = e.target.files?.[0];
    validateProposalPdf(file);
    e.target.value = "";
  };

  // 드래그 앤 드롭
  const handlePdfDrop = (e) => {
    e.preventDefault();
    setIsDraggingPdf(false);

    const file = e.dataTransfer.files?.[0];
    validateProposalPdf(file);
  };

  // 첨부 파일 제거
  const handleRemovePdf = () => {
    if (propPdfFile?._previewUrl) {
      URL.revokeObjectURL(propPdfFile._previewUrl);
    }

    setPropPdfFile(null);
    setPropError("");
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();

    if (!isLogIn) {
      setPropError("로그인한 사용자만 시나리오 제안을 제출할 수 있습니다.");
      return;
    }

    if (!propTitle.trim()) {
      setPropError("시나리오 제목을 입력해 주세요.");
      return;
    }

    if (!propPdfFile) {
      setPropError("시나리오 PDF 파일을 첨부해 주세요.");
      return;
    }

    try {
      const formData = new FormData();

      const dto = {
        title: propTitle.trim(),
        content: propContent.trim(),
      };

      formData.append(
        "dto",
        new Blob([JSON.stringify(dto)], {
          type: "application/json",
        }),
      );

      formData.append("file", propPdfFile);

      await AxiosApi.scenarioCreate(formData);

      const listRes = await AxiosApi.scenarioMy();

      const proposals = listRes.data.map((item) => ({
        id: item.id,
        title: item.title,
        status:
          item.status === "PENDING"
            ? "대기"
            : item.status === "APPROVED"
              ? "채택"
              : item.status === "REJECTED"
                ? "반려"
                : item.status,
        pdfOriginalName: item.pdfOriginalName,
        hasPdf: item.hasPdf,
      }));

      setMyProposals(proposals);

      if (propPdfFile?._previewUrl) {
        URL.revokeObjectURL(propPdfFile._previewUrl);
      }

      setPropTitle("");
      setPropContent("");
      setPropPdfFile(null);
      setPropError("");
      setIsProposalModalOpen(false);

      alert("시나리오 제안이 등록되었습니다.");
    } catch (error) {
      console.error("시나리오 제안 등록 실패:", error);
      setPropError(
        error.response?.data?.message || "시나리오 제안 등록에 실패했습니다.",
      );
    }
  };
  useEffect(() => {
    if (!isLogIn) {
      setMyProposals([]);
      return;
    }

    const fetchMyProposals = async () => {
      try {
        const res = await AxiosApi.scenarioMy();

        const proposals = res.data.map((item) => ({
          id: item.id,
          title: item.title,
          status:
            item.status === "PENDING"
              ? "대기"
              : item.status === "APPROVED"
                ? "채택"
                : item.status === "REJECTED"
                  ? "반려"
                  : item.status,
          pdfOriginalName: item.pdfOriginalName,
          hasPdf: item.hasPdf,
        }));

        setMyProposals(proposals);
      } catch (error) {
        console.error("내 시나리오 제안 조회 실패:", error);
      }
    };

    fetchMyProposals();
  }, [isLogIn]);

  return (
    <PageShell>
      <CommunityWrapper>
        <Panel as="section" className="comm-panel">
          <div className="comm-header">
            <SectionTitle title="커뮤니티" />

            <div className="comm-actions">
              <button
                type="button"
                className="comm-secondary-btn"
                onClick={() => setIsMyProposalOpen(true)}
              >
                내 시나리오 제안 ({myProposals.length})
              </button>
              <button
                type="button"
                className="comm-secondary-btn"
                onClick={() => {
                  setPropError("");
                  setIsProposalModalOpen(true);
                }}
              >
                시나리오 제안하기
              </button>
              <button
                type="button"
                className="comm-primary-btn"
                onClick={() => {
                  setEditingPost(null);
                  setPostTitle("");
                  setPostContent("");
                  setPostError("");
                  setIsPostModalOpen(true);
                }}
              >
                + 글쓰기
              </button>
            </div>

            <div className="comm-divider">
              <Divider />
            </div>
          </div>

          <div className="comm-toolbar">
            <div className="comm-search" role="search">
              <IconBadge $src={searchIcon} $size={18} />
              <Input
                type="search"
                aria-label="커뮤니티 검색"
                placeholder="제목·작성자 검색"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
          </div>

          <div className="comm-list">
            {visibleItems.length === 0 ? (
              <p className="comm-notice-date">등록된 게시글이 없습니다.</p>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  className="comm-row"
                  onClick={() => {
                    if (item.type === "NOTICE") {
                      setViewingNotice(item);
                    } else {
                      setViewingPost(item);
                    }
                  }}
                >
                  <span className="comm-row-title">
                    {item.type === "NOTICE" ? "[공지] " : ""}
                    {item.title}
                  </span>

                  <span className="comm-row-meta">
                    <span>{item.author}</span>
                    <span>{item.date}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </Panel>
      </CommunityWrapper>

      <Modal
        isOpen={Boolean(viewingNotice)}
        onClose={() => setViewingNotice(null)}
        title={viewingNotice?.title ?? "공지사항"}
        width="90%"
        maxWidth="760px"
        maxHeight="90vh"
      >
        {viewingNotice && (
          <div className="modal-stack">
            <p className="modal-content-box">{viewingNotice.content}</p>
            <div className="modal-footer">
              <Btn type="button" onClick={() => setViewingNotice(null)}>
                닫기
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(viewingPost)}
        onClose={() => setViewingPost(null)}
        title={viewingPost?.title ?? "게시글"}
        width="90%"
        maxWidth="760px"
        maxHeight="90vh"
      >
        {viewingPost && (
          <ProposalModalStyles>
            <div className="modal-stack">
              <span className="my-proposal-sub">
                작성자: {viewingPost.author}
                {viewingPost.date ? ` · ${viewingPost.date}` : ""}
              </span>

              <p className="modal-content-box">{viewingPost.content}</p>

              <div className="modal-footer">
                {isMyPost(viewingPost) && (
                  <>
                    <Btn
                      type="button"
                      onClick={() => handleEditPost(viewingPost)}
                    >
                      수정
                    </Btn>

                    <Btn
                      type="button"
                      onClick={() => handleDeletePost(viewingPost)}
                    >
                      삭제
                    </Btn>
                  </>
                )}

                <Btn type="button" onClick={() => setViewingPost(null)}>
                  닫기
                </Btn>
              </div>
            </div>
          </ProposalModalStyles>
        )}
      </Modal>

      <Modal
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingPost(null);
          setPostTitle("");
          setPostContent("");
          setPostError("");
        }}
        title={editingPost ? "게시글 수정" : "커뮤니티 글쓰기"}
        width="90%"
        maxWidth="760px"
        maxHeight="90vh"
      >
        <ProposalModalStyles>
          <form className="modal-stack" onSubmit={handleCreatePost}>
            <div className="modal-field">
              <label htmlFor="comm-post-title">제목</label>
              <Input
                id="comm-post-title"
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="제목을 입력하세요"
              />
            </div>

            <div className="modal-field">
              <label htmlFor="comm-post-content">내용</label>
              <Input
                id="comm-post-content"
                type="text"
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="내용을 입력하세요"
              />
            </div>

            {postError && <p className="modal-error">{postError}</p>}

            <div className="modal-footer">
              {!isLogIn && (
                <Btn type="button" onClick={() => navigate("/login")}>
                  로그인하러 가기
                </Btn>
              )}

              <Btn
                type="button"
                onClick={() => {
                  setIsPostModalOpen(false);
                  setEditingPost(null);
                  setPostTitle("");
                  setPostContent("");
                  setPostError("");
                }}
              >
                취소
              </Btn>

              <Btn type="submit">{editingPost ? "수정 완료" : "등록"}</Btn>
            </div>
          </form>
        </ProposalModalStyles>
      </Modal>

      <Modal
        isOpen={isProposalModalOpen}
        onClose={() => {
          setIsProposalModalOpen(false);
          setPropTitle("");
          setPropError("");
          setIsDraggingPdf(false);
          handleRemovePdf();
        }}
        title="시나리오 제안하기"
        width="90%"
        maxWidth="760px"
        maxHeight="90vh"
      >
        <ProposalModalStyles>
          <form className="modal-stack" onSubmit={handleSubmitProposal}>
            <div className="modal-field">
              <label htmlFor="prop-title">시나리오 제목</label>
              <Input
                id="prop-title"
                type="text"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder="시나리오 제목"
              />
            </div>
            <div className="modal-field">
              <label htmlFor="prop-content">시나리오 내용 (선택)</label>
              <Input
                id="prop-content"
                type="text"
                value={propContent}
                onChange={(e) => setPropContent(e.target.value)}
                placeholder="시나리오에 대한 설명을 입력해 주세요."
              />
            </div>
            <div className="modal-field">
              {!propPdfFile && <label htmlFor="prop-pdf">시나리오 PDF 첨부</label>}

              {!propPdfFile ? (
                <label
                  htmlFor="prop-pdf"
                  className={`pdf-drop-zone ${isDraggingPdf ? "dragging" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingPdf(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDraggingPdf(false);
                  }}
                  onDrop={handlePdfDrop}
                >
                  <span className="pdf-icon">PDF</span>

                  <strong>PDF 파일을 여기에 놓으세요</strong>

                  <span>파일을 드래그하거나 클릭하여 선택할 수 있습니다.</span>

                  <span className="pdf-limit">PDF 형식 · 최대 20MB</span>

                  <input
                    id="prop-pdf"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfChange}
                    hidden
                  />
                </label>
              ) : (
                <div className="pdf-attached">
                  <span>
                    첨부파일 - <strong>{propPdfFile.name}</strong>
                    &nbsp;&nbsp;
                    {(propPdfFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>

                  <Btn type="button" onClick={handleRemovePdf}>
                    파일 삭제
                  </Btn>
                </div>
              )}
            </div>

            {propError && <p className="modal-error">{propError}</p>}

            <div className="modal-footer">
              <Btn
                type="button"
                onClick={() => {
                  setIsProposalModalOpen(false);
                  setPropTitle("");
                  setPropError("");
                  setIsDraggingPdf(false);
                  handleRemovePdf();
                }}
              >
                취소
              </Btn>

              <Btn type="submit">제안 제출</Btn>
            </div>
          </form>
        </ProposalModalStyles>
      </Modal>

      <Modal
        isOpen={isMyProposalOpen}
        onClose={() => setIsMyProposalOpen(false)}
        title="내 시나리오 제안 현황"
        width="90%"
        maxWidth="760px"
        maxHeight="90vh"
      >
        <ProposalModalStyles>
          <div className="modal-stack">
            {myProposals.length === 0 ? (
              <p className="my-proposal-sub">
                제출한 시나리오 제안이 없습니다.
              </p>
            ) : (
              <div className="my-proposal-list">
                {/* 목록 제목 */}
                <div className="my-proposal-row my-proposal-header">
                  <span>시나리오 제목</span>
                  <span>첨부 PDF</span>
                  <span style={{ textAlign: "center" }}>심사 상태</span>
                </div>
                <br />

                {/* 제안 목록 */}
                {myProposals.map((item) => (
                  <div
                    key={item.id}
                    className="my-proposal-row my-proposal-data"
                  >
                    {/* 시나리오 제목 */}
                    <div className="my-proposal-title">{item.title}</div>

                    {/* PDF 파일명 */}
                    <div className="my-proposal-file">
                      {item.hasPdf ? (
                        <>
                          <span style={{ color: "#d76b61", fontWeight: 700 }}>
                            PDF
                          </span>
                          &nbsp;&nbsp;
                          <span className="my-proposal-file-name">
                            {item.pdfOriginalName || "첨부 PDF"}
                          </span>
                        </>
                      ) : (
                        <span className="my-proposal-file-name">
                          첨부 파일 없음
                        </span>
                      )}
                    </div>

                    {/* 심사 상태 */}
                    <div className="my-proposal-status-area">
                      <span
                        className={`my-proposal-status ${
                          item.status === "대기"
                            ? "pending"
                            : item.status === "채택"
                              ? "approved"
                              : "rejected"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 닫기 버튼 */}
            <div className="modal-footer">
              <Btn type="button" onClick={() => setIsMyProposalOpen(false)}>
                닫기
              </Btn>
            </div>
          </div>
        </ProposalModalStyles>
      </Modal>
    </PageShell>
  );
};

export default Community;
