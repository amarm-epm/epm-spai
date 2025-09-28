# Decision Categories and Guidelines

This document defines the categories for Architecture Decision Records (ADRs) and provides guidelines for when to create decisions and how to categorize them.

## Decision Categories

### 1. Strategic Decisions (ADR-001 to ADR-099)

**Definition:** High-level decisions about project direction, scope, priorities, and overall approach.

**Examples:**
- Project development methodology choices
- Major scope changes or feature prioritization
- Timeline and milestone decisions
- Resource allocation strategies
- Partnership or integration decisions

**When to Create:**
- Major changes in project direction or scope
- Significant timeline or resource decisions
- Strategic partnerships or technology adoptions
- Changes in project goals or success criteria

### 2. Architecture Decisions (ADR-100 to ADR-199)

**Definition:** Decisions related to system architecture, component design, data flow, and overall technical structure.

**Examples:**
- System architecture patterns (MVC, microservices, etc.)
- Data flow and component interaction patterns
- Database schema major changes
- API design patterns and conventions
- Module organization and boundaries

**When to Create:**
- Major architectural pattern decisions
- Significant changes to system structure
- Database schema design choices
- Integration architecture decisions
- Performance architecture decisions

### 3. Technology Decisions (ADR-200 to ADR-299)

**Definition:** Decisions about technology stack, frameworks, libraries, tools, and platforms.

**Examples:**
- Framework selection (React, Vue, Angular)
- Database technology choices (PostgreSQL, MongoDB)
- Development tools and IDEs
- Third-party library selections
- Hosting and infrastructure decisions

**When to Create:**
- Major technology stack decisions
- Framework or library selections
- Tool adoption or replacement
- Infrastructure platform choices
- Security technology decisions

### 4. Process Decisions (ADR-300 to ADR-399)

**Definition:** Decisions about development processes, workflows, methodologies, and team practices.

**Examples:**
- Code review processes
- Testing strategies and frameworks
- Deployment and release processes
- Documentation standards
- Quality assurance procedures

**When to Create:**
- Changes to development workflow
- Testing strategy decisions
- Code quality and review process changes
- Documentation standard updates
- Release and deployment process changes

### 5. Implementation Decisions (ADR-400+)

**Definition:** Specific implementation approaches, coding practices, and technical implementation details.

**Examples:**
- Specific algorithm or data structure choices
- Code organization patterns
- Error handling strategies
- Performance optimization approaches
- Security implementation details

**When to Create:**
- Significant implementation pattern decisions
- Algorithm or approach selections
- Code organization standards
- Error handling strategy decisions
- Performance optimization choices

## Decision Guidelines

### When to Create an ADR

**Always Create ADRs For:**
- Decisions that affect multiple team members
- Choices between multiple viable alternatives
- Decisions that have long-term consequences
- Architectural or technology choices
- Process changes that affect workflow
- Decisions that are likely to be questioned later

**Consider Creating ADRs For:**
- Complex implementation decisions
- Decisions that required significant research
- Choices that involve trade-offs
- Decisions that might need to be revisited
- Learning opportunities for the team

**Don't Create ADRs For:**
- Simple, obvious choices with no alternatives
- Temporary or experimental decisions
- Personal coding style preferences
- Minor tool or utility selections
- Decisions that can be easily reversed

### ADR Quality Standards

**Required Elements:**
- Clear, descriptive title
- Proper status (Proposed, Accepted, Rejected, etc.)
- Complete context explaining the situation
- All viable options considered with pros/cons
- Clear rationale for the decision
- Expected consequences (positive, negative, neutral)

**Best Practices:**
- Write for future team members who weren't part of the decision
- Include links to relevant discussions or documentation
- Be objective and factual in the context section
- Clearly explain why alternatives were rejected
- Include implementation notes and follow-up actions
- Set review dates for major decisions

### Status Management

**Status Lifecycle:**
1. **Proposed:** Initial ADR created, decision under consideration
2. **Accepted:** Decision approved and in effect
3. **Rejected:** Decision was considered but not adopted
4. **Superseded:** Decision replaced by a newer ADR
5. **Deprecated:** Decision no longer relevant to the project

**Status Updates:**
- Always update the index when status changes
- Link superseding ADRs to superseded ones
- Explain rationale for status changes in the ADR
- Archive deprecated ADRs but keep them for historical reference

## Integration with Project Workflow

### Task Management Integration
- Reference relevant ADRs in task descriptions
- Create follow-up tasks from ADR action items
- Link completed tasks back to informing ADRs
- Use ADR decisions to guide task prioritization

### Documentation Integration
- Reference ADRs in technical documentation
- Use ADRs to explain architectural choices
- Include ADR links in code comments for major decisions
- Reference ADRs in project specifications

### Review and Retrospective Integration
- Review ADR consequences during retrospectives
- Assess decision quality and outcomes
- Identify patterns in decision-making
- Use ADRs to onboard new team members

## Maintenance and Governance

### Regular Reviews
- Monthly review of active ADRs
- Quarterly assessment of ADR outcomes
- Annual review of the ADR process itself
- Update categories and guidelines as needed

### Quality Assurance
- Peer review of proposed ADRs
- Completeness check before acceptance
- Regular audit of ADR index accuracy
- Template updates based on usage patterns

---

**Version:** 1.0
**Last Updated:** 2025-09-28
**Next Review:** 2025-10-28