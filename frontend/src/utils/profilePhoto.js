// 미리보기와 저장에 같은 정사각형 이미지를 사용한다.
export async function preparePhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("JPG, PNG, WebP 사진을 선택해 주세요.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("10MB 이하의 사진을 선택해 주세요.");
  }

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("사진을 열 수 없어요. 다른 파일을 선택해 주세요.");
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const size = Math.min(side, 480);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(
      bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2,
      side, side, 0, 0, size, size
    );
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("사진을 처리하지 못했어요.");
    return blob;
  } finally {
    bitmap.close();
  }
}
