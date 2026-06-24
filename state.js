// src/state.js — Global bot state machine
'use strict';

const EventEmitter = require('events');

class BotState extends EventEmitter {
  constructor() {
    super();
    this.reset();
  }

  reset() {
    this._status        = 'starting';   // starting | qr_ready | connected | disconnected | error
    this._qrCode        = null;
    this._qrDataUrl     = null;
    this._connectedAt   = null;
    this._disconnectedAt= null;
    this._reconnectCount= 0;
    this._sentMessages  = [];           // [{ts, type, preview}]
    this._scheduledJobs = [];           // node-schedule Job[]
    this._nextEvents    = [];           // [{time, label}] upcoming scheduled events
    this._stats = {
      totalSent: 0,
      totalMedia: 0,
      totalErrors: 0,
      startedAt: new Date().toISOString(),
    };
  }

  // ── Getters ──────────────────────────────────────────────────────────────
  get status()        { return this._status; }
  get qrCode()        { return this._qrCode; }
  get qrDataUrl()     { return this._qrDataUrl; }
  get connectedAt()   { return this._connectedAt; }
  get disconnectedAt(){ return this._disconnectedAt; }
  get reconnectCount(){ return this._reconnectCount; }
  get stats()         { return { ...this._stats }; }
  get sentMessages()  { return [...this._sentMessages]; }
  get nextEvents()    { return [...this._nextEvents]; }
  get isConnected()   { return this._status === 'connected'; }

  // ── Setters / transitions ──────────────────────────────────────────────
  setStatus(status) {
    const prev = this._status;
    this._status = status;
    this.emit('status', { prev, curr: status });
  }

  setQR(raw, dataUrl) {
    this._qrCode   = raw;
    this._qrDataUrl= dataUrl;
    this.setStatus('qr_ready');
    this.emit('qr', { raw, dataUrl });
  }

  setConnected() {
    this._connectedAt = new Date().toISOString();
    this._qrCode      = null;
    this._qrDataUrl   = null;
    this.setStatus('connected');
    this.emit('connected');
  }

  setDisconnected() {
    this._disconnectedAt = new Date().toISOString();
    this._reconnectCount++;
    this.setStatus('disconnected');
    this.emit('disconnected');
  }

  recordSent(type, preview, isMedia = false) {
    const entry = { ts: new Date().toISOString(), type, preview: preview?.substring(0, 80) };
    this._sentMessages.push(entry);
    if (this._sentMessages.length > 200) this._sentMessages.shift();
    this._stats.totalSent++;
    if (isMedia) this._stats.totalMedia++;
    this.emit('sent', entry);
  }

  recordError() {
    this._stats.totalErrors++;
  }

  setNextEvents(events) {
    this._nextEvents = events;
  }

  registerJob(job) {
    this._scheduledJobs.push(job);
  }

  cancelAllJobs() {
    this._scheduledJobs.forEach(j => { try { j.cancel(); } catch(_) {} });
    this._scheduledJobs = [];
  }

  toJSON() {
    return {
      status:         this._status,
      connectedAt:    this._connectedAt,
      disconnectedAt: this._disconnectedAt,
      reconnectCount: this._reconnectCount,
      stats:          this._stats,
      nextEvents:     this._nextEvents.slice(0, 10),
      recentMessages: this._sentMessages.slice(-20),
    };
  }
}

module.exports = new BotState(); // singleton
