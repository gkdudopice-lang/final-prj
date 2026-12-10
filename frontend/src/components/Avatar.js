import React from "react";
import styled from "styled-components";

/* ───────── 스타일 컴포넌트 ───────── */
const StyledAvatar = styled.div`
  width: ${({ size }) => size}px;
  height: ${({ size }) => size}px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;

  background-color: var(--surface-2);
  border: 1px solid var(--border);

  color: var(--text);
  font-size: ${({ size }) => size * 0.4}px;
  font-weight: 600;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

/* ───────── Avatar 컴포넌트 ───────── */
const Avatar = ({ src, name = "사용자", size = 40 }) => {
  const [imageError, setImageError] = React.useState(false);

  React.useEffect(() => {
    setImageError(false);
  }, [src]);

  return (
    <StyledAvatar size={size}>
      {src && !imageError ? (
        <img
          src={src}
          alt={`${name} 프로필`}
          onError={() => setImageError(true)}
        />
      ) : (
        name.charAt(0)
      )}
    </StyledAvatar>
  );
};

export default Avatar;
