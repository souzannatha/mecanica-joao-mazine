import "fastify";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      sessionId: string;
    };
    user: {
      sub: string;
      sessionId: string;
      jti: string;
    };
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: import("fastify").preHandlerHookHandler;
  }
}
