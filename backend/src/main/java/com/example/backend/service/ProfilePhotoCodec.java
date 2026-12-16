package com.example.backend.service;

import com.example.backend.exception.CustomException;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Set;

final class ProfilePhotoCodec {
    private static final int MAX_BYTES = 1024 * 1024;
    private static final int MAX_SIDE = 480;

    private ProfilePhotoCodec() {}

    // 파일명과 Content-Type을 신뢰하지 않고 실제 이미지 형식과 크기를 확인한다.
    static byte[] toPng(MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw new CustomException(HttpStatus.valueOf(413), "PHOTO_TOO_LARGE", "프로필 사진이 너무 큽니다.");
        }
        try (var stream = file.getInputStream();
             var input = new MemoryCacheImageInputStream(stream)) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalidPhoto();
            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                if (!Set.of("PNG", "JPEG").contains(reader.getFormatName().toUpperCase(java.util.Locale.ROOT))
                        || reader.getWidth(0) > MAX_SIDE || reader.getHeight(0) > MAX_SIDE) {
                    throw invalidPhoto();
                }
                BufferedImage decoded = reader.read(0);
                // 픽셀만 새 이미지로 복사해 파일의 메타데이터 등은 저장하지 않는다.
                var image = new BufferedImage(decoded.getWidth(), decoded.getHeight(), BufferedImage.TYPE_INT_ARGB);
                var graphics = image.createGraphics();
                try {
                    graphics.drawImage(decoded, 0, 0, null);
                } finally {
                    graphics.dispose();
                }
                var bytes = new ByteArrayOutputStream();
                ImageIO.write(image, "png", bytes);
                return bytes.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw invalidPhoto();
        }
    }

    private static CustomException invalidPhoto() {
        return new CustomException("INVALID_PHOTO", "사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.");
    }
}
