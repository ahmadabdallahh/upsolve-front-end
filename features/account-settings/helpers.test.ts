import { describe, expect, it } from "vitest";
import type { User } from "@/lib/api/contracts";
import {
  avatarSrc,
  buildProfileUpdate,
  describeDevice,
  maskIp,
  profileFormFromUser,
} from "./helpers";

const user: User = {
  id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
  username: "coder_17",
  email: "coder@example.com",
  role: "user",
  codeforcesHandle: "tourist",
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  displayName: "Old Name",
  bio: null,
  links: { website: "https://old.example", github: null },
  avatarUrl: null,
  deactivatedAt: null,
  twoFactorEnabled: false,
};

describe("account settings helpers", () => {
  it("seeds the profile form from the user", () => {
    const form = profileFormFromUser(user);
    expect(form.username).toBe("coder_17");
    expect(form.codeforcesHandle).toBe("tourist");
    expect(form.links.website).toBe("https://old.example");
    expect(form.links.github).toBe("");
  });

  it("sends only changed fields, normalizing empty values to null", () => {
    const current = { ...user, bio: "Old bio" };
    const form = profileFormFromUser(current);
    form.displayName = "  New Name  ";
    form.bio = "";
    form.links.website = "";
    form.links.github = " https://github.com/coder ";

    expect(buildProfileUpdate(form, current)).toEqual({
      displayName: "New Name",
      bio: null,
      links: { website: null, github: "https://github.com/coder" },
    });
  });

  it("sends no payload when nothing changed", () => {
    expect(buildProfileUpdate(profileFormFromUser(user), user)).toEqual({});
  });

  it("maps backend avatar paths onto the configured API origin", () => {
    expect(avatarSrc("/api/v1/avatars/user-1?v=key")).toBe(
      "http://localhost:8000/api/v1/avatars/user-1?v=key",
    );
    expect(avatarSrc(null)).toBeNull();
  });
});

it("describes user agents and masks IP addresses for session lists", () => {
  expect(
    describeDevice(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
    ),
  ).toBe("Chrome on Windows");
  expect(describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1")).toBe(
    "Safari on iOS",
  );
  expect(describeDevice(null)).toBeNull();
  expect(maskIp("203.0.113.42")).toBe("203.0.113.x");
  expect(maskIp("2001:db8:85a3::8a2e")).toBe("2001:db8:…");
  expect(maskIp(null)).toBeNull();
});
