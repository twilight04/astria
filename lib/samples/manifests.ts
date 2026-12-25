import type { MinimalManifest } from "@/lib/parser/package-parser";

export interface SampleManifest {
  id: string;
  label: string;
  subtitle: string;
  sourceLabel: string;
  manifest: MinimalManifest;
  transitiveMap: Record<string, MinimalManifest>;
}

export const SAMPLE_MANIFESTS: SampleManifest[] = [
  {
    id: "astria",
    label: "astria",
    subtitle: "WebGL / Next.js instrument",
    sourceLabel: "sample · astria",
    manifest: {
      name: "astria",
      version: "0.1.0",
      description:
        "Interactive 3D dependency atlas built with Next.js, React Three Fiber, and Zustand.",
      license: "MIT",
      dependencies: {
        "@react-three/drei": "^10.7.8",
        "@react-three/fiber": "^9.7.0",
        "@react-three/postprocessing": "^3.1.1",
        "framer-motion": "^13.3.0",
        "lucide-react": "^1.46.0",
        next: "16.3.5",
        postprocessing: "^6.39.5",
        react: "19.2.8",
        "react-dom": "19.2.8",
        three: "^0.186.0",
        zustand: "^5.0.15",
      },
      devDependencies: {
        "@tailwindcss/postcss": "^4",
        "@types/node": "^20",
        "@types/react": "^19",
        "@types/three": "^0.186.0",
        eslint: "^9",
        "eslint-config-next": "16.3.5",
        tailwindcss: "^4",
        typescript: "^5",
      },
    },
    transitiveMap: {
      next: {
        description: "The React Framework for production web applications.",
        license: "MIT",
        homepage: "https://nextjs.org",
        repository: "https://github.com/vercel/next.js",
        dependencies: {
          "caniuse-lite": "^1.0.300016",
          postcss: "8.4.49",
          "styled-jsx": "5.1.6",
          "@swc/helpers": "0.5.15",
          sharp: "^0.33.5",
        },
      },
      react: {
        description: "JavaScript library for building user interfaces.",
        license: "MIT",
        homepage: "https://react.dev",
        repository: "https://github.com/facebook/react",
        dependencies: {
          "loose-envify": "^1.4.0",
        },
      },
      "react-dom": {
        description: "React package for working with the DOM.",
        license: "MIT",
        homepage: "https://react.dev",
        repository: "https://github.com/facebook/react",
        dependencies: {
          scheduler: "^0.25.0",
        },
      },
      "@react-three/fiber": {
        description: "A React renderer for Three.js.",
        license: "MIT",
        homepage: "https://r3f.docs.pmnd.rs",
        repository: "https://github.com/pmndrs/react-three-fiber",
        dependencies: {
          "react-reconciler": "^0.31.0",
          "suspend-react": "^0.1.3",
          "its-fine": "^2.0.0",
        },
      },
      "@react-three/drei": {
        description: "Useful helpers for @react-three/fiber.",
        license: "MIT",
        homepage: "https://drei.docs.pmnd.rs",
        repository: "https://github.com/pmndrs/drei",
        dependencies: {
          "troika-three-text": "^0.52.0",
          "three-stdlib": "^2.35.0",
          "maath": "^0.10.8",
          "meshline": "^3.3.1",
          "camera-controls": "^2.9.0",
        },
      },
      "@react-three/postprocessing": {
        description: "Postprocessing wrapper for React Three Fiber.",
        license: "MIT",
        repository: "https://github.com/pmndrs/react-postprocessing",
        dependencies: {
          n8ao: "^1.9.3",
        },
      },
      three: {
        description: "JavaScript 3D library.",
        license: "MIT",
        homepage: "https://threejs.org",
        repository: "https://github.com/mrdoob/three.js",
      },
      postprocessing: {
        description:
          "A post processing library that provides the means to implement image filter effects for three.js.",
        license: "Zlib",
        repository: "https://github.com/pmndrs/postprocessing",
      },
      "framer-motion": {
        description: "A production-ready motion library for React.",
        license: "MIT",
        homepage: "https://www.framer.com/motion",
        repository: "https://github.com/motiondivision/motion",
        dependencies: {
          "motion-dom": "^12.0.0",
          "motion-utils": "^12.0.0",
          tslib: "^2.4.0",
        },
      },
      "lucide-react": {
        description: "Beautiful & consistent icon toolkit made by the community.",
        license: "ISC",
        homepage: "https://lucide.dev",
        repository: "https://github.com/lucide-icons/lucide",
      },
      zustand: {
        description: "Bear necessities for state management in React.",
        license: "MIT",
        repository: "https://github.com/pmndrs/zustand",
        dependencies: {
          "use-sync-external-store": "^1.4.0",
        },
      },
      typescript: {
        description: "TypeScript is a language for application-scale JavaScript.",
        license: "Apache-2.0",
        homepage: "https://www.typescriptlang.org",
        repository: "https://github.com/microsoft/TypeScript",
      },
      tailwindcss: {
        description: "A utility-first CSS framework for rapidly building custom interfaces.",
        license: "MIT",
        homepage: "https://tailwindcss.com",
        repository: "https://github.com/tailwindlabs/tailwindcss",
      },
      "@tailwindcss/postcss": {
        description: "PostCSS plugin for Tailwind CSS v4.",
        license: "MIT",
        dependencies: {
          "@alloc/quick-lru": "^5.2.0",
          lightningcss: "^1.28.0",
        },
      },
      eslint: {
        description: "An AST-based pattern checker for JavaScript.",
        license: "MIT",
        homepage: "https://eslint.org",
        repository: "https://github.com/eslint/eslint",
        dependencies: {
          espree: "^10.3.0",
          ajv: "^6.12.6",
          minimatch: "^3.1.2",
        },
      },
      "eslint-config-next": {
        description: "ESLint configuration used by Next.js.",
        license: "MIT",
        dependencies: {
          "@next/eslint-plugin-next": "16.3.5",
        },
      },
      "troika-three-text": {
        description: "SDF text rendering for Three.js.",
        license: "MIT",
        dependencies: {
          "bidi-js": "^1.0.3",
          "troika-worker-utils": "^0.52.0",
        },
      },
      "three-stdlib": {
        description: "Stand-alone port of Three.js examples/js.",
        license: "MIT",
        dependencies: {
          fflate: "^0.8.2",
        },
      },
      sharp: {
        description: "High performance Node.js image processing.",
        license: "Apache-2.0",
        homepage: "https://sharp.pixelplumbing.com",
        dependencies: {
          semver: "^7.6.3",
          color: "^4.2.3",
        },
      },
      postcss: {
        description: "Tool for transforming styles with JS plugins.",
        license: "MIT",
        dependencies: {
          nanoid: "^3.3.7",
          picocolors: "^1.1.0",
          "source-map-js": "^1.2.1",
        },
      },
      "motion-dom": {
        description: "DOM animation engine for Motion.",
        license: "MIT",
      },
      ajv: {
        description: "Another JSON Schema Validator.",
        license: "MIT",
        dependencies: {
          "fast-deep-equal": "^3.1.3",
        },
      },
    },
  },
  {
    id: "cloud-studio",
    label: "cloud-studio",
    subtitle: "Heavyweight desktop / SaaS",
    sourceLabel: "sample · cloud-studio",
    manifest: {
      name: "@acme/cloud-studio",
      version: "2.4.0",
      description:
        "Desktop telemetry studio illustrating high-footprint package concentrations.",
      license: "MIT",
      dependencies: {
        electron: "^33.2.0",
        "aws-sdk": "^2.1692.0",
        googleapis: "^144.0.0",
        "@prisma/client": "^6.1.0",
        "monaco-editor": "^0.52.0",
        echarts: "^5.5.1",
        d3: "^7.9.0",
        rxjs: "^7.8.1",
        lodash: "^4.17.21",
        react: "^19.0.0",
        "react-dom": "^19.0.0",
        zustand: "^5.0.2",
      },
      devDependencies: {
        playwright: "^1.49.0",
        cypress: "^13.17.0",
        prisma: "^6.1.0",
        typescript: "^5.7.2",
        vite: "^6.0.3",
        esbuild: "^0.24.0",
        sass: "^1.82.0",
      },
      peerDependencies: {
        "@types/node": ">=20",
      },
      optionalDependencies: {
        sharp: "^0.33.5",
        firebase: "^11.1.0",
      },
    },
    transitiveMap: {
      electron: {
        description: "Build cross platform desktop apps with web technologies.",
        license: "MIT",
        homepage: "https://electronjs.org",
        dependencies: {
          "@electron/get": "^2.0.3",
          "extract-zip": "^2.0.1",
        },
      },
      "aws-sdk": {
        description: "AWS SDK for JavaScript (v2 monolithic bundle).",
        license: "Apache-2.0",
        homepage: "https://aws.amazon.com/sdk-for-javascript",
        dependencies: {
          "xml2js": "0.6.2",
          jmespath: "0.16.0",
          uuid: "8.0.0",
          querystring: "0.2.0",
        },
      },
      googleapis: {
        description: "Google APIs Node.js Client.",
        license: "Apache-2.0",
        dependencies: {
          "google-auth-library": "^9.14.2",
          "gaxios": "^6.7.0",
        },
      },
      "@prisma/client": {
        description: "Prisma Client is an auto-generated, type-safe query builder.",
        license: "Apache-2.0",
        homepage: "https://www.prisma.io",
      },
      prisma: {
        description: "Next-generation ORM for Node.js and TypeScript.",
        license: "Apache-2.0",
        dependencies: {
          "@prisma/engines": "6.1.0",
        },
      },
      "monaco-editor": {
        description: "A browser based code editor powering VS Code.",
        license: "MIT",
        homepage: "https://microsoft.github.io/monaco-editor",
      },
      echarts: {
        description: "Apache ECharts charting and data visualization library.",
        license: "Apache-2.0",
        dependencies: {
          zrender: "5.6.0",
          tslib: "2.3.0",
        },
      },
      d3: {
        description: "Data-Driven Documents.",
        license: "ISC",
        homepage: "https://d3js.org",
        dependencies: {
          "d3-array": "^3.2.4",
          "d3-scale": "^4.0.2",
          "d3-shape": "^3.2.0",
          "d3-force": "^3.0.0",
        },
      },
      vite: {
        description: "Next generation frontend tooling.",
        license: "MIT",
        homepage: "https://vite.dev",
        dependencies: {
          rollup: "^4.28.0",
          postcss: "^8.4.49",
        },
      },
      playwright: {
        description: "High-level API to automate Chromium, Firefox and WebKit.",
        license: "Apache-2.0",
        dependencies: {
          "playwright-core": "1.49.0",
        },
      },
      cypress: {
        description: "Fast, easy and reliable testing for anything in a browser.",
        license: "MIT",
        dependencies: {
          chalk: "^4.1.2",
          execa: "^5.1.1",
          "fs-extra": "^9.1.0",
        },
      },
      "google-auth-library": {
        description: "Google APIs Authentication Client Library.",
        license: "Apache-2.0",
        dependencies: {
          ecdsa: "^0.1.0",
          jws: "^4.0.0",
        },
      },
      rollup: {
        description: "Next-generation ES module bundler.",
        license: "MIT",
      },
      lodash: {
        description: "Lodash modular utilities.",
        license: "MIT",
      },
      rxjs: {
        description: "Reactive Extensions for modern JavaScript.",
        license: "Apache-2.0",
      },
    },
  },
  {
    id: "ui-primitives",
    label: "ui-primitives",
    subtitle: "Lean design system package",
    sourceLabel: "sample · ui-primitives",
    manifest: {
      name: "@atelier/primitives",
      version: "1.2.0",
      description:
        "Zero-bloat accessible component primitives with strict peer boundaries.",
      license: "MIT",
      dependencies: {
        clsx: "^2.1.1",
        "tailwind-merge": "^2.6.0",
        "class-variance-authority": "^0.7.1",
        "aria-hidden": "^1.2.4",
      },
      peerDependencies: {
        react: "^18 || ^19",
        "react-dom": "^18 || ^19",
        tailwindcss: "^4.0.0",
      },
      devDependencies: {
        "@storybook/react": "^8.4.7",
        typescript: "^5.7.2",
        vite: "^6.0.3",
        jest: "^29.7.0",
        eslint: "^9.16.0",
      },
    },
    transitiveMap: {
      "class-variance-authority": {
        description: "CSS-in-TS variant authoring utility.",
        license: "Apache-2.0",
        dependencies: {
          clsx: "^2.1.1",
        },
      },
      "tailwind-merge": {
        description: "Merge Tailwind CSS classes without style conflicts.",
        license: "MIT",
      },
      clsx: {
        description: "A tiny utility for constructing className strings conditionally.",
        license: "MIT",
      },
      "@storybook/react": {
        description: "Storybook for React UI component development.",
        license: "MIT",
        dependencies: {
          "@storybook/core": "^8.4.7",
          "@babel/core": "^7.26.0",
        },
      },
      jest: {
        description: "Delightful JavaScript testing.",
        license: "MIT",
        dependencies: {
          "jest-cli": "^29.7.0",
          "jest-runner": "^29.7.0",
        },
      },
      "@babel/core": {
        description: "Babel compiler core.",
        license: "MIT",
        dependencies: {
          "@babel/parser": "^7.26.0",
          "@babel/traverse": "^7.26.0",
          semver: "^6.3.1",
        },
      },
    },
  },
];
