import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import styled from "styled-components";

import megaphoneIcon from "../assets/icons/megaphone.svg";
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

const defaultPinnedNotices = [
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
];

const defaultPosts = [
  {
    id: 201,
    title: "첫 판 플레이 후기 공유합니다",
    content: "질문 순서만 잘 잡으면 추리하는 맛이 확실히 살아납니다.",
    author: "유저A",
    authorId: "user_a",
    date: "오늘",
  },
];

const getShortDate = () => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${mm}.${dd}`;
};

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

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }

  .my-proposal-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--border-soft);
    border-radius: 8px;
    background: var(--surface-2);
  }

  .my-proposal-title {
    font-size: 14px;
    font-weight: 600;
  }

  .my-proposal-sub {
    font-size: 12px;
    color: var(--text-2);
  }
`;

const Community = ({ pinnedNotices = defaultPinnedNotices }) => {
  // 공통 Layout 이 내려주는 값(status, profile)으로 로그인 상태 판단 (Layout 은 수정하지 않음)
  const { status, profile } = useOutletContext() ?? {};
  const navigate = useNavigate();

  const isLogIn = status === "ready";
  const currentUser = {
    userId: profile?.userId ?? "",
    nickname: profile?.nickname ?? "회원",
  };

  const [posts, setPosts] = useState(defaultPosts);
  const [myProposals, setMyProposals] = useState([]);
  const [keyword, setKeyword] = useState("");

  const [viewingNotice, setViewingNotice] = useState(null);
  const [viewingPost, setViewingPost] = useState(null);

  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postError, setPostError] = useState("");

  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [propTitle, setPropTitle] = useState("");
  const [propSummary, setPropSummary] = useState("");
  const [propContent, setPropContent] = useState("");
  const [propPdfFile, setPropPdfFile] = useState(null);
  const [propError, setPropError] = useState("");

  const [isMyProposalOpen, setIsMyProposalOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (propPdfFile?._previewUrl) {
        URL.revokeObjectURL(propPdfFile._previewUrl);
      }
    };
  }, [propPdfFile]);

  const topNotices = useMemo(
    () => pinnedNotices.filter((n) => n.pinned !== false),
    [pinnedNotices],
  );

  const visiblePosts = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q),
    );
  }, [posts, keyword]);

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!isLogIn) {
      setPostError("로그인한 사용자만 글을 작성할 수 있습니다.");
      return;
    }
    if (!postTitle.trim() || !postContent.trim()) {
      setPostError("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    const newPost = {
      id: Date.now(),
      title: postTitle.trim(),
      content: postContent.trim(),
      author: currentUser?.nickname || currentUser?.userId || "회원",
      authorId: currentUser?.userId || "",
      date: getShortDate(),
    };

    setPosts((prev) => [newPost, ...prev]);
    setPostTitle("");
    setPostContent("");
    setPostError("");
    setIsPostModalOpen(false);
  };

  const handlePdfChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setPropError("PDF 파일(.pdf)만 첨부할 수 있습니다.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setPropError(`최대 ${MAX_PDF_MB}MB까지 첨부할 수 있습니다.`);
      e.target.value = "";
      return;
    }
    if (propPdfFile?._previewUrl) {
      URL.revokeObjectURL(propPdfFile._previewUrl);
    }
    setPropError("");
    file._previewUrl = URL.createObjectURL(file);
    setPropPdfFile(file);
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();

    if (!isLogIn) {
      setPropError("로그인한 사용자만 시나리오 제안을 제출할 수 있습니다.");
      return;
    }

    if (!propTitle.trim() || !propContent.trim()) {
      setPropError("시나리오 제목과 내용을 입력해 주세요.");
      return;
    }

    try {
      const formData = new FormData();

      // 시나리오 정보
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

      // PDF 파일이 있으면 함께 전송
      if (propPdfFile) {
        formData.append("file", propPdfFile);
      }

      // 백엔드에 시나리오 등록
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
        adminMemo: item.adminMemo,
        pdfOriginalName: item.pdfOriginalName,
        hasPdf: item.hasPdf,
      }));

      setMyProposals(proposals);

      setPropTitle("");
      setPropSummary("");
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
          adminMemo: item.adminMemo,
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

          {topNotices.length > 0 && (
            <div className="comm-notice-box" aria-label="고정 공지사항">
              <div className="comm-notice-heading">
                <IconBadge $src={megaphoneIcon} $size={15} />
                <span>관리자 공지</span>
              </div>
              {topNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  className="comm-notice-item"
                  onClick={() => setViewingNotice(notice)}
                >
                  <span className="comm-notice-title">{notice.title}</span>
                  <span className="comm-notice-date">{notice.date}</span>
                </button>
              ))}
            </div>
          )}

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
            {visiblePosts.length === 0 ? (
              <p className="comm-notice-date">등록된 게시글이 없습니다.</p>
            ) : (
              visiblePosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  className="comm-row"
                  onClick={() => setViewingPost(post)}
                >
                  <span className="comm-row-title">{post.title}</span>
                  <span className="comm-row-meta">
                    <span>{post.author}</span>
                    <span>{post.date}</span>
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
      >
        {viewingNotice && (
          <div className="modal-stack">
            <p className="modal-content-box">{viewingNotice.content}</p>
            {viewingNotice.pdf?.url && (
              <a href={viewingNotice.pdf.url} target="_blank" rel="noreferrer">
                첨부 PDF 열기 ({viewingNotice.pdf.name})
              </a>
            )}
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
      >
        {viewingPost && (
          <div className="modal-stack">
            <span className="my-proposal-sub">
              작성자: {viewingPost.author} · {viewingPost.date}
            </span>
            <p className="modal-content-box">{viewingPost.content}</p>
            <div className="modal-footer">
              <Btn type="button" onClick={() => setViewingPost(null)}>
                닫기
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
        title="커뮤니티 글쓰기"
      >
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
            <textarea
              id="comm-post-content"
              className="modal-textarea"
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
            <Btn type="button" onClick={() => setIsPostModalOpen(false)}>
              취소
            </Btn>
            <Btn type="submit">등록</Btn>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        title="시나리오 제안하기"
        maxWidth="600px"
        maxHeight="100vh"
      >
        <form className="modal-stack" onSubmit={handleSubmitProposal}>
          <div className="modal-field">
            <label htmlFor="prop-title">시나리오 제목</label>
            <Input
              id="prop-title"
              type="text"
              value={propTitle}
              onChange={(e) => setPropTitle(e.target.value)}
              placeholder="제안할 시나리오 제목"
            />
          </div>
          <div className="modal-field">
            <label htmlFor="prop-summary">한 줄 요약</label>
            <Input
              id="prop-summary"
              type="text"
              value={propSummary}
              onChange={(e) => setPropSummary(e.target.value)}
              placeholder="간단한 배경 요약 (스포일러 주의)"
            />
          </div>
          <div className="modal-field">
            <label htmlFor="prop-content">문제 상황 및 정답/진상</label>
            <textarea
              id="prop-content"
              className="modal-textarea"
              value={propContent}
              onChange={(e) => setPropContent(e.target.value)}
              placeholder="관리자 검토용으로 문제 상황과 정답/진상을 작성하세요 (일반 유저에게는 공개되지 않습니다)"
            />
          </div>
          <div className="modal-field">
            <label htmlFor="prop-pdf">시나리오 PDF 첨부 (선택)</label>
            <input
              id="prop-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfChange}
            />
          </div>
          {propError && <p className="modal-error">{propError}</p>}
          <div className="modal-footer">
            <Btn type="button" onClick={() => setIsProposalModalOpen(false)}>
              취소
            </Btn>
            <Btn type="submit">제안 제출</Btn>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isMyProposalOpen}
        onClose={() => setIsMyProposalOpen(false)}
        title="내 시나리오 제안 현황"
      >
        <div className="modal-stack">
          {myProposals.length === 0 ? (
            <p className="my-proposal-sub">제출한 시나리오 제안이 없습니다.</p>
          ) : (
            myProposals.map((item) => (
              <div key={item.id} className="my-proposal-item">
                <div>
                  <div className="my-proposal-title">{item.title}</div>
                  <div className="my-proposal-sub">
                    상태: {item.status}
                    {item.adminMemo ? ` · 메모: ${item.adminMemo}` : ""}
                    {item.hasPdf && ` · PDF: ${item.pdfOriginalName}`}
                  </div>
                </div>
              </div>
            ))
          )}
          <div className="modal-footer">
            <Btn type="button" onClick={() => setIsMyProposalOpen(false)}>
              닫기
            </Btn>
          </div>
        </div>
      </Modal>
    </PageShell>
  );
};

export default Community;
