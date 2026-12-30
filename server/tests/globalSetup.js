import { MongoMemoryServer } from 'mongodb-memory-server-core';

/** Starts a real MongoDB for the tests, or uses MONGODB_TEST_URI if it is set. */
export default async function setup(project) {
  if (process.env.MONGODB_TEST_URI) {
    project.provide('mongoUri', process.env.MONGODB_TEST_URI);
    return undefined;
  }
  const mongo = await MongoMemoryServer.create();
  project.provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
