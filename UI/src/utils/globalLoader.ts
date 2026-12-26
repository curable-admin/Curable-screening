import axios from 'axios';

interface TrackedAxiosConfig {
  method?: string;
  skipLoader?: boolean;
  showLoaderImmediately?: boolean;
  __globalLoaderEnd?: () => void;
}

interface AxiosInterceptorManager<T> {
  use: (
    onFulfilled?: (value: T) => T | Promise<T>,
    onRejected?: (error: any) => any
  ) => number;
}

interface AxiosLikeInstance {
  interceptors: {
    request: AxiosInterceptorManager<any>;
    response: AxiosInterceptorManager<any>;
  };
}

interface LoaderState {
  activeRequests: number;
  activeWriteRequests: number;
  isVisible: boolean;
  isWriting: boolean;
}

type LoaderListener = (state: LoaderState) => void;

const WRITE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

let activeRequests = 0;
let activeWriteRequests = 0;

const listeners = new Set<LoaderListener>();
const trackedConfigs = new WeakSet<object>();
const attachedInstances = new WeakSet<object>();

function getSnapshot(): LoaderState {
  const isWriting = activeWriteRequests > 0;
  const isVisible = activeRequests > 0;
  return { activeRequests, activeWriteRequests, isVisible, isWriting };
}

function notify() {
  const snapshot = getSnapshot();
  listeners.forEach((listener) => listener(snapshot));
}

export function subscribeGlobalLoader(listener: LoaderListener): () => void {
  listeners.add(listener);
  listener(getSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function isGlobalWritePending(): boolean {
  return activeWriteRequests > 0;
}

export function isGlobalLoaderVisible(): boolean {
  return getSnapshot().isVisible;
}

/**
 * Helper to opt a silent background axios request (e.g. token refresh)
 * out of the global blocking loader without adding extra HTTP headers.
 */
export function withSkipLoader<T extends object>(config: T = {} as T): T {
  return { ...config, skipLoader: true };
}

/**
 * Helper to show the blocking loader immediately for a button-triggered
 * GET request (e.g. duplicate check on Next click).
 */
export function withImmediateLoader<T extends object>(config: T = {} as T): T {
  return { ...config, showLoaderImmediately: true };
}

/**
 * Starts tracking a request in the global blocking loader.
 * Used automatically for write requests (POST/PUT/PATCH/DELETE) and
 * explicitly opted-in button actions (withImmediateLoader / fetch writes).
 */
export function beginGlobalRequest(options?: { isWrite?: boolean; immediate?: boolean }): () => void {
  const isWrite = options?.isWrite ?? false;
  let ended = false;

  activeRequests += 1;
  if (isWrite) {
    activeWriteRequests += 1;
  }
  notify();

  return () => {
    if (ended) return;
    ended = true;
    finishRequest(isWrite);
  };
}

function finishRequest(isWrite: boolean) {
  activeRequests = Math.max(0, activeRequests - 1);
  if (isWrite) {
    activeWriteRequests = Math.max(0, activeWriteRequests - 1);
  }
  notify();
}

function startConfig(config: TrackedAxiosConfig) {
  if (!config || config.skipLoader || trackedConfigs.has(config)) return;

  const method = (config.method || 'get').toLowerCase();
  const isWrite = WRITE_METHODS.has(method);
  const explicitImmediate = Boolean(config.showLoaderImmediately);

  // Skip passive GET requests (e.g. cascading dropdown lookups) to prevent flickering.
  if (!isWrite && !explicitImmediate) return;

  const end = beginGlobalRequest({ isWrite });
  trackedConfigs.add(config);
  config.__globalLoaderEnd = end;
}

function endConfig(config?: TrackedAxiosConfig) {
  if (!config || !trackedConfigs.has(config)) return;
  trackedConfigs.delete(config);
  const end = config.__globalLoaderEnd;
  if (end) {
    delete config.__globalLoaderEnd;
    end();
  }
}

/**
 * Attaches the global loader & double-click blocking interceptors to an Axios instance.
 * Safe to call multiple times on the same instance.
 */
export function attachGlobalLoader<T>(instance: T): T {
  const axiosLike = instance as unknown as AxiosLikeInstance;
  if (!axiosLike || !axiosLike.interceptors || attachedInstances.has(axiosLike)) {
    return instance;
  }
  attachedInstances.add(axiosLike);

  axiosLike.interceptors.request.use(
    (config: TrackedAxiosConfig) => {
      startConfig(config);
      return config;
    },
    (error: any) => {
      endConfig(error?.config);
      return Promise.reject(error);
    }
  );

  axiosLike.interceptors.response.use(
    (response: any) => {
      endConfig(response?.config);
      return response;
    },
    (error: any) => {
      endConfig(error?.config);
      return Promise.reject(error);
    }
  );

  return instance;
}

// Automatically attach to the default axios instance on import.
attachGlobalLoader(axios);
