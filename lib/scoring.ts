export const matchExperience = (candidateYears: number, jobRequirement: string): number => {
  if (!jobRequirement) return 75; // no requirement = good
  const req = jobRequirement.toLowerCase();
  if (req.includes('fresher') || req.includes('0-1') || req.includes('0 year')) {
    return candidateYears <= 1 ? 100 : candidateYears <= 2 ? 75 : 50;
  }
  if (req.includes('1-2') || req.includes('1-3')) {
    return candidateYears >= 1 && candidateYears <= 3 ? 100 : 70;
  }
  if (req.includes('2-5') || req.includes('3-5')) {
    return candidateYears >= 2 && candidateYears <= 5 ? 100 : 65;
  }
  if (req.includes('5+') || req.includes('senior')) {
    return candidateYears >= 5 ? 100 : Math.max(40, candidateYears * 15);
  }
  return 75;
};

export const generateReason = (skillScore: number, expScore: number, matched: string[], missing: string[]): string => {
  if (skillScore >= 80) return `Strong match — ${matched.length} key skills align perfectly`;
  if (skillScore >= 60) {
    const tip = missing.length > 0 ? `, add ${missing.slice(0, 2).join(', ')} to improve` : '';
    return `Good match — ${matched.length} skills match${tip}`;
  }
  if (skillScore >= 40) {
    const tip = missing.length > 0 ? ` adding ${missing.slice(0, 3).join(', ')} to your resume` : ' building more relevant skills';
    return `Fair match — consider${tip}`;
  }
  if (missing.length > 0) {
    return `Partial match — ${missing.length} skills needed: ${missing.slice(0, 2).join(', ')}`;
  }
  return `Partial match — limited skill data available for this job`;
};

export const computeScore = (
  resumeSkills: string[],
  jobSkills: string[],
  experienceYears: number,
  jobExperience: string,
  jobId: string = ""
) => {
  let skillScore = 0;
  let matched: string[] = [];
  let missing: string[] = [];

  if (!jobSkills || jobSkills.length === 0) {
    skillScore = 35; // Lower default for "unknown" skills
  } else {
    const resumeLower = (resumeSkills || []).map((s) => s.toLowerCase());
    matched = jobSkills.filter((skill) =>
      resumeLower.some((r) => r.includes(skill.toLowerCase()) || skill.toLowerCase().includes(r))
    );
    missing = jobSkills.filter(
      (skill) => !resumeLower.some((r) => r.includes(skill.toLowerCase()) || skill.toLowerCase().includes(r))
    );
    skillScore = Math.round((matched.length / jobSkills.length) * 100);
  }

  const expScore = matchExperience(experienceYears, jobExperience);

  // Final score
  // Base score 15 + skill (60%) + exp (25%)
  let finalScore = Math.round(skillScore * 0.6 + expScore * 0.25 + 15);
  
  // Add deterministic jitter based on jobId so different jobs don't all look identical (e.g. 64%)
  if (jobId) {
    const charSum = jobId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const jitter = (charSum % 9) - 4; // -4 to +4
    finalScore += jitter;
  } else {
    // Fallback to random jitter if no ID
    const jitter = Math.floor(Math.random() * 7) - 3; 
    finalScore += jitter;
  }

  return {
    score: Math.min(100, Math.max(0, finalScore)),
    matched_skills: matched,
    missing_skills: missing,
    experience_match: expScore,
    one_line_reason: generateReason(skillScore, expScore, matched, missing),
  };
};
