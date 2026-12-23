import {derive} from "~/utils/crypto/derive.ts";

export const useCrypto = () => {
    function deriveWrap(key: Uint8Array) {
        return derive(key, "v1/wrap")
    }

    function deriveAuth(key: Uint8Array) {
        return derive(key, "v1/auth")
    }

    return {
        deriveWrap,
        deriveAuth,
    }
}