package com.agritrack.news;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface AgriNewsRepository
        extends JpaRepository<AgriNewsItem, UUID>, JpaSpecificationExecutor<AgriNewsItem> {

    boolean existsByExternalUrl(String externalUrl);
}
