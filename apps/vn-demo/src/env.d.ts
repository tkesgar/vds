/// <reference types="vite/client" />

declare module "*.vds" {
  const entries: import("@tkesgar/vds").VDSCompilerOutput;
  export default entries;
}
