package com.example.backend.rag.event;

import com.example.backend.rag.client.RagClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class ChatIndexEventListener {
    private final RagClient ragClient;

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleChatIndex(ChatIndexEvent event) {

        log.info("RAG 색인 이벤트 수신.messageId={}",
                event.request().messageId());
        ragClient.indexChat(event.request());
    }
}
