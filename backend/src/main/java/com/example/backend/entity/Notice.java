
package com.example.backend.entity;

import com.example.backend.constant.NoticeCategory;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "notice")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Notice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NoticeCategory category;

    @Column(nullable = false)
    private boolean pinned;

    public void update(
            String title,
            String content,
            NoticeCategory category,
            boolean pinned
    ) {
        this.title = title;
        this.content = content;
        this.category = category;
        this.pinned = pinned;
    }
}
