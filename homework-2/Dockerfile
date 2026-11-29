FROM node:26-alpine AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.25-alpine AS backend
RUN apk add --no-cache gcc musl-dev
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY src ./src
RUN CGO_ENABLED=1 go build -o /server ./src/cmd/server

FROM alpine:3.22
RUN addgroup -S support && adduser -S support -G support && mkdir /data && chown support:support /data
WORKDIR /app
COPY --from=backend /server ./server
COPY --from=web /app/frontend/dist ./frontend/dist
USER support
ENV ADDR=0.0.0.0:8080 TICKET_DB=/data/tickets.db
EXPOSE 8080
CMD ["./server"]
