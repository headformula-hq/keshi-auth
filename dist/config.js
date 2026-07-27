export function defineAuth(input) {
    return { callbackPath: "/auth/callback", ...input };
}
// Un path è protetto se coincide con un prefisso configurato o vi sta sotto.
// Il confronto su "p + '/'" evita che "/app" catturi anche "/applicazioni".
export function isProtectedPath(pathname, protectedPaths) {
    return protectedPaths.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
