package main

import (
	"homework2/src/support"
	"log"
	"net/http"
	"os"
	"time"
)

func main() {
	path := os.Getenv("TICKET_DB")
	if path == "" {
		path = "tickets.db"
	}
	store, err := support.Open(path)
	if err != nil {
		log.Fatal(err)
	}
	defer store.Close()
	address := os.Getenv("ADDR")
	if address == "" {
		address = "127.0.0.1:8080"
	}
	mux := http.NewServeMux()
	api := support.NewHandler(store)
	mux.Handle("/tickets", api)
	mux.Handle("/tickets/", api)
	mux.Handle("/health", api)
	mux.Handle("/", http.FileServer(http.Dir("frontend/dist")))
	server := &http.Server{Addr: address, Handler: mux, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second}
	log.Printf("Support desk listening on http://%s", address)
	log.Fatal(server.ListenAndServe())
}
