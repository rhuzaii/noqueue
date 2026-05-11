package com.noqueue.gateway.filter;

import com.noqueue.shared.security.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.List;

@Slf4j
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/v1/users/register",
            "/api/v1/users/login",
            "/api/v1/users/refresh-token",
            "/api/v1/queue/status",
            "/api/v1/queue/business/",
            "/api/v1/businesses/nearby",
            "/api/v1/business/",
            "/api/v1/predictions/",
            "/actuator"
    );

    private final JwtService jwtService;

    public JwtAuthFilter(@Value("${jwt.secret}") String secret) {
        this.jwtService = new JwtService(secret);
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();

        // WebSocket upgrade — skip JWT check
        if (exchange.getRequest().getHeaders().getUpgrade() != null) {
            return chain.filter(exchange);
        }

        String authHeader = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        boolean hasToken = authHeader != null && authHeader.startsWith("Bearer ");

        // For public paths: if a token is present inject headers; always proceed without auth check
        if (isPublicPath(path)) {
            if (hasToken) {
                try {
                    String token = authHeader.substring(7);
                    if (jwtService.isTokenValid(token)) {
                        String userId = jwtService.extractUserId(token).toString();
                        String role = jwtService.extractRole(token);
                        ServerHttpRequest mutated = exchange.getRequest().mutate()
                                .header("X-User-Id", userId)
                                .header("X-User-Role", role != null ? role : "CUSTOMER")
                                .build();
                        return chain.filter(exchange.mutate().request(mutated).build());
                    }
                } catch (Exception e) {
                    log.debug("Optional JWT processing failed on public path: {}", e.getMessage());
                }
            }
            return chain.filter(exchange);
        }

        // Protected paths require a valid token
        if (!hasToken) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String token = authHeader.substring(7);
        if (!jwtService.isTokenValid(token)) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        try {
            String userId = jwtService.extractUserId(token).toString();
            String role = jwtService.extractRole(token);

            ServerHttpRequest mutated = exchange.getRequest().mutate()
                    .header("X-User-Id", userId)
                    .header("X-User-Role", role != null ? role : "CUSTOMER")
                    .build();

            return chain.filter(exchange.mutate().request(mutated).build());
        } catch (Exception e) {
            log.warn("JWT processing failed: {}", e.getMessage());
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }
    }

    private boolean isPublicPath(String path) {
        return PUBLIC_PATHS.stream().anyMatch(path::startsWith);
    }

    @Override
    public int getOrder() {
        return -100;
    }
}
