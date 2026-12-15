package com.agritrack.schemes;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GovtSchemeRepository extends JpaRepository<GovtScheme, UUID> {

    List<GovtScheme> findAllByActiveTrueOrderByStateScopeAscCreatedAtAsc();
}
